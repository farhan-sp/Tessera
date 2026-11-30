/**
 * Modul Evaluasi Kuantitatif untuk Steganografi LSB dan Shamir Secret Sharing.
 * Menyediakan perhitungan PSNR, MSE, Entropi Shannon, BER, Levenshtein, dan SHA-256.
 */

export interface StegoMetrics {
  mse: number;
  psnr: number;
}

export interface TextSimilarityMetrics {
  distance: number;
  cer: number; // Character Error Rate (%)
  similarity: number; // Persentase kesamaan (%)
  isExactMatch: boolean;
}

export interface BinaryIntegrityMetrics {
  ber: number; // Bit Error Rate (%)
  totalBits: number;
  errorBits: number;
  isExactMatch: boolean;
}

/**
 * Menghitung MSE dan PSNR antara piksel gambar sampul asli (cover) dan citra stego.
 * Hanya membandingkan kanal R, G, B (kanal Alpha dilewati).
 */
export function calculatePSNRAndMSE(
  coverPixels: Uint8ClampedArray,
  stegoPixels: Uint8ClampedArray
): StegoMetrics {
  let sumSquaredDiff = 0;
  let count = 0;

  for (let i = 0; i < coverPixels.length; i += 4) {
    for (let c = 0; c < 3; c++) {
      const diff = coverPixels[i + c] - stegoPixels[i + c];
      sumSquaredDiff += diff * diff;
      count++;
    }
  }

  const mse = count > 0 ? sumSquaredDiff / count : 0;
  // Jika MSE = 0 (identik sempurna), PSNR teoretis tak terhingga, kita batas di 99.99 dB
  const psnr = mse === 0 ? 99.99 : 10 * Math.log10((255 * 255) / mse);

  return {
    mse: Number(mse.toFixed(4)),
    psnr: Number(psnr.toFixed(2)),
  };
}

/**
 * Menghitung Entropi Informasi Shannon H(X) dari byte data.
 * Skala 0 s/d 8.0 bit/byte.
 */
export function calculateShannonEntropy(data: Uint8Array): number {
  if (data.length === 0) return 0;

  const freq = new Map<number, number>();
  for (let i = 0; i < data.length; i++) {
    freq.set(data[i], (freq.get(data[i]) || 0) + 1);
  }

  let entropy = 0;
  const len = data.length;
  for (const count of freq.values()) {
    const p = count / len;
    entropy -= p * Math.log2(p);
  }

  return Number(entropy.toFixed(4));
}

/**
 * Menghitung SHA-256 hex string dari Uint8Array menggunakan Web Crypto API
 */
export async function computeSHA256Hex(data: Uint8Array): Promise<string> {
  const hashBuf = await crypto.subtle.digest("SHA-256", data as unknown as BufferSource);
  return Array.from(new Uint8Array(hashBuf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/**
 * Menghitung Bit Error Rate (BER) antara data biner awal dan hasil pemulihan.
 */
export function calculateBitErrorRate(
  original: Uint8Array,
  recovered: Uint8Array
): BinaryIntegrityMetrics {
  const maxLen = Math.max(original.length, recovered.length);
  const minLen = Math.min(original.length, recovered.length);
  let errorBits = 0;

  // Bandingkan byte yang saling beririsan
  for (let i = 0; i < minLen; i++) {
    let xor = original[i] ^ recovered[i];
    while (xor > 0) {
      errorBits += xor & 1;
      xor >>= 1;
    }
  }

  // Jika panjang berbeda, setiap byte sisa dihitung sebagai 8 bit error
  if (maxLen > minLen) {
    errorBits += (maxLen - minLen) * 8;
  }

  const totalBits = maxLen * 8;
  const ber = totalBits > 0 ? (errorBits / totalBits) * 100 : 0;

  return {
    ber: Number(ber.toFixed(2)),
    totalBits,
    errorBits,
    isExactMatch: errorBits === 0 && original.length === recovered.length,
  };
}

/**
 * Menghitung Levenshtein Distance, Character Error Rate (CER), dan persentase kesamaan teks.
 */
export function calculateLevenshteinAndCER(
  original: string,
  recovered: string
): TextSimilarityMetrics {
  const m = original.length;
  const n = recovered.length;

  if (m === 0 && n === 0) {
    return { distance: 0, cer: 0, similarity: 100, isExactMatch: true };
  }

  // Optimized two-row dynamic programming
  let prevRow = new Array(n + 1);
  let currRow = new Array(n + 1);

  for (let j = 0; j <= n; j++) prevRow[j] = j;

  for (let i = 1; i <= m; i++) {
    currRow[0] = i;
    for (let j = 1; j <= n; j++) {
      if (original[i - 1] === recovered[j - 1]) {
        currRow[j] = prevRow[j - 1];
      } else {
        currRow[j] = 1 + Math.min(prevRow[j], currRow[j - 1], prevRow[j - 1]);
      }
    }
    const temp = prevRow;
    prevRow = currRow;
    currRow = temp;
  }

  const distance = prevRow[n];
  const maxLen = Math.max(m, n);
  const cer = maxLen > 0 ? (distance / maxLen) * 100 : 0;
  const similarity = Math.max(0, 100 - cer);

  return {
    distance,
    cer: Number(cer.toFixed(2)),
    similarity: Number(similarity.toFixed(2)),
    isExactMatch: distance === 0,
  };
}
