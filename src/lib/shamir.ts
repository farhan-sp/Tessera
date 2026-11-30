/**
 * Shamir Secret Sharing di GF(256)
 * Polinomial tak tereduksi: x^8 + x^4 + x^3 + x + 1  = 0x11b
 *
 * Referensi: Shamir, A. (1979). "How to share a secret."
 */

const POLY = 0x11b;
const MAX_RANDOM_CHUNK = 65536;

// --- Aritmetika GF(256) ---

function gfAdd(a: number, b: number): number {
  return a ^ b;
}

function gfMulBitwise(a: number, b: number): number {
  let p = 0;
  let hi: number;
  for (let i = 0; i < 8; i++) {
    if (b & 1) p ^= a;
    hi = a & 0x80;
    a = (a << 1) & 0xff;
    if (hi) a ^= POLY & 0xff;
    b >>= 1;
  }
  return p;
}

// Tabel eksponensial dan logaritma di GF(256) menggunakan generator primitif 0x03 (orde 255)
const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
{
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_EXP[i + 255] = x;
    GF_LOG[x] = i;
    x = gfMulBitwise(x, 3);
  }
}

function gfMul(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function gfInv(a: number): number {
  if (a === 0) throw new Error("GF invers dari 0 tidak terdefinisi");
  return GF_EXP[255 - GF_LOG[a]];
}

function gfDiv(a: number, b: number): number {
  const inv = gfInv(b);
  return gfMul(a, inv);
}

// Mengisi buffer acak kriptografis dalam potongan maks 65.536 byte (batas Web Crypto API)
function fillRandomBytes(buf: Uint8Array): void {
  for (let offset = 0; offset < buf.length; offset += MAX_RANDOM_CHUNK) {
    const end = Math.min(offset + MAX_RANDOM_CHUNK, buf.length);
    crypto.getRandomValues(buf.subarray(offset, end));
  }
}

// Evaluasi polinom di titik x
function evalPoly(coeffs: Uint8Array, x: number): number {
  let result = 0;
  for (let i = coeffs.length - 1; i >= 0; i--) {
    result = gfAdd(gfMul(result, x), coeffs[i]);
  }
  return result;
}

// --- Publik API ---

export interface Share {
  x: number;         // indeks (1..N)
  y: Uint8Array;     // nilai evaluasi polinom per byte
}

/**
 * Memecah `secret` menjadi N bagian dengan ambang K.
 * Minimal K bagian dibutuhkan untuk memulihkan rahasia.
 */
export function split(secret: Uint8Array, n: number, k: number): Share[] {
  if (k < 2 || n < k || n > 255) {
    throw new Error(`Parameter tidak valid: 2 ≤ K (${k}) ≤ N (${n}) ≤ 255`);
  }

  const len = secret.length;
  const shares: Share[] = Array.from({ length: n }, (_, i) => ({
    x: i + 1,
    y: new Uint8Array(len),
  }));

  const randomBytes = new Uint8Array(len * (k - 1));
  fillRandomBytes(randomBytes);

  const coeffs = new Uint8Array(k);

  for (let byteIdx = 0; byteIdx < len; byteIdx++) {
    // coeffs[0] = byte rahasia, coeffs[1..k-1] = acak
    coeffs[0] = secret[byteIdx];
    const randOffset = byteIdx * (k - 1);
    for (let i = 1; i < k; i++) {
      coeffs[i] = randomBytes[randOffset + i - 1];
    }

    for (let si = 0; si < n; si++) {
      shares[si].y[byteIdx] = evalPoly(coeffs, shares[si].x);
    }
  }

  return shares;
}

/**
 * Memulihkan rahasia dari minimal K bagian menggunakan interpolasi Lagrange di x=0.
 */
export function combine(shares: Share[]): Uint8Array {
  if (shares.length === 0) throw new Error("Tidak ada bagian yang diberikan");

  const len = shares[0].y.length;
  const seenX = new Set<number>();

  for (const share of shares) {
    if (!Number.isInteger(share.x) || share.x < 1 || share.x > 255) {
      throw new Error(`Indeks bagian (x=${share.x}) tidak valid`);
    }
    if (seenX.has(share.x)) {
      throw new Error("Terdapat indeks bagian (x) yang duplikat");
    }
    seenX.add(share.x);
    if (share.y.length !== len) {
      throw new Error("Panjang data antar bagian tidak sama");
    }
  }

  const k = shares.length;
  // Precompute basis Lagrange l_i(0) yang hanya bergantung pada koordinat x
  const lagrangeCoeffs = new Uint8Array(k);
  for (let i = 0; i < k; i++) {
    let num = 1;
    let den = 1;
    for (let j = 0; j < k; j++) {
      if (i === j) continue;
      // num *= (0 - x_j) = x_j  (di GF(256), -x = x)
      num = gfMul(num, shares[j].x);
      // den *= (x_i - x_j)
      den = gfMul(den, gfAdd(shares[i].x, shares[j].x));
    }
    lagrangeCoeffs[i] = gfDiv(num, den);
  }

  const secret = new Uint8Array(len);

  for (let byteIdx = 0; byteIdx < len; byteIdx++) {
    let value = 0;
    for (let i = 0; i < k; i++) {
      value ^= gfMul(shares[i].y[byteIdx], lagrangeCoeffs[i]);
    }
    secret[byteIdx] = value;
  }

  return secret;
}

