"use client";

import { useState } from "react";
import {
  Activity,
  Copy,
  Check,
  ChevronDown,
  ChevronUp,
  ShieldCheck,
  Eye,
  FileCheck2,
} from "lucide-react";
import { type TextSimilarityMetrics, type BinaryIntegrityMetrics } from "@/lib/metrics";

export interface EvaluationData {
  title?: string;
  stego?: {
    avgPsnr: number;
    avgMse: number;
    shareCount: number;
  };
  shamir?: {
    k: number;
    n: number;
    usedShares?: number;
    avgEntropy?: number;
  };
  fidelity?: {
    isExactMatch: boolean;
    sha256Original?: string;
    sha256Recovered?: string;
    binary?: BinaryIntegrityMetrics;
    text?: TextSimilarityMetrics;
  };
}

interface EvaluationPanelProps {
  data: EvaluationData;
}

export default function EvaluationPanel({ data }: EvaluationPanelProps) {
  const [isOpenDetails, setIsOpenDetails] = useState(false);
  const [copied, setCopied] = useState(false);

  const { stego, shamir, fidelity } = data;

  const handleCopyReport = () => {
    let report = `### LAPORAN EVALUASI MODEL TESSERA\n\n`;

    if (stego) {
      report += `#### 1. Evaluasi Model Steganografi (LSB Image)\n`;
      report += `- Rata-rata PSNR : ${stego.avgPsnr} dB (${stego.avgPsnr >= 50 ? "Kualitas Sangat Baik / Imperceptible" : "Terdistorsi"})\n`;
      report += `- Rata-rata MSE  : ${stego.avgMse}\n`;
      report += `- Jumlah Gambar  : ${stego.shareCount} Pecahan PNG\n\n`;
    }

    if (shamir) {
      report += `#### 2. Evaluasi Model Shamir Secret Sharing\n`;
      report += `- Ambang Batas (K/N) : Minimal ${shamir.k} dari ${shamir.n} bagian\n`;
      if (shamir.usedShares !== undefined) {
        report += `- Bagian Digunakan   : ${shamir.usedShares} bagian\n`;
      }
      if (shamir.avgEntropy !== undefined) {
        report += `- Entropi Shannon    : ${shamir.avgEntropy} bit/byte (Skala ideal: ~8.00)\n`;
      }
      report += `\n`;
    }

    if (fidelity) {
      report += `#### 3. Evaluasi Kesamaan Data (Input vs Recovered)\n`;
      report += `- Status Integritas  : ${fidelity.isExactMatch ? "100% IDENTIK (LOSSLESS)" : "TIDAK COCOK / GAGAL"}\n`;
      if (fidelity.binary) {
        report += `- Bit Error Rate (BER): ${fidelity.binary.ber}%\n`;
        report += `- Bit Error / Total  : ${fidelity.binary.errorBits} / ${fidelity.binary.totalBits} bit\n`;
      }
      if (fidelity.text) {
        report += `- Kesamaan Teks      : ${fidelity.text.similarity}%\n`;
        report += `- Levenshtein Dist   : ${fidelity.text.distance}\n`;
        report += `- Char Error Rate    : ${fidelity.text.cer}%\n`;
      }
      if (fidelity.sha256Original && fidelity.sha256Recovered) {
        report += `- SHA-256 Original   : ${fidelity.sha256Original}\n`;
        report += `- SHA-256 Recovered  : ${fidelity.sha256Recovered}\n`;
      }
    }

    navigator.clipboard.writeText(report);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="rounded-xl border border-zinc-200/90 bg-white p-4 shadow-2xs space-y-3.5">
      {/* Header Panel */}
      <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
            <Activity className="h-4 w-4" />
          </div>
          <div>
            <h4 className="text-xs font-semibold text-zinc-900">
              {data.title || "Tolak Ukur & Evaluasi Kuantitatif"}
            </h4>
            <p className="text-[11px] text-zinc-500">
              Pengujian fidelitas steganografi, ambang batas Shamir, dan integritas data
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleCopyReport}
          className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1 text-xs font-medium text-zinc-700 hover:bg-zinc-100 transition-colors"
          title="Salin ringkasan evaluasi dalam format Markdown untuk laporan/skripsi"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-600" />
              <span className="text-emerald-700">Tersalin!</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5 text-zinc-500" />
              <span>Salin Laporan</span>
            </>
          )}
        </button>
      </div>

      {/* Grid Kartu Metrik */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        {/* Kartu 1: Steganografi */}
        {stego ? (
          <div className="rounded-lg border border-zinc-100 bg-zinc-50/70 p-3 space-y-1">
            <div className="flex items-center justify-between text-zinc-500 text-[11px]">
              <span className="flex items-center gap-1">
                <Eye className="h-3.5 w-3.5 text-blue-500" />
                <span>Steganografi</span>
              </span>
              <span className="rounded bg-blue-100/70 px-1.5 py-0.2 text-[10px] font-semibold text-blue-700">
                LSB 1-bit
              </span>
            </div>
            <div className="flex items-baseline gap-1.5 pt-0.5">
              <span className="text-base font-bold text-zinc-900">{stego.avgPsnr}</span>
              <span className="text-xs text-zinc-500">dB</span>
              <span className="ml-auto text-[11px] font-medium text-emerald-600">
                {stego.avgPsnr >= 50 ? "Sangat Baik" : "Baik"}
              </span>
            </div>
            <p className="text-[10px] text-zinc-400">
              MSE: {stego.avgMse} · {stego.shareCount} citra PNG
            </p>
          </div>
        ) : null}

        {/* Kartu 2: Shamir Secret Sharing */}
        {shamir ? (
          <div className="rounded-lg border border-zinc-100 bg-zinc-50/70 p-3 space-y-1">
            <div className="flex items-center justify-between text-zinc-500 text-[11px]">
              <span className="flex items-center gap-1">
                <ShieldCheck className="h-3.5 w-3.5 text-purple-500" />
                <span>Secret Sharing</span>
              </span>
              <span className="rounded bg-purple-100/70 px-1.5 py-0.2 text-[10px] font-semibold text-purple-700">
                GF(256)
              </span>
            </div>
            <div className="flex items-baseline gap-1.5 pt-0.5">
              <span className="text-base font-bold text-zinc-900">
                {shamir.k} <span className="text-xs font-normal text-zinc-400">dari</span> {shamir.n}
              </span>
              <span className="ml-auto text-[11px] font-medium text-purple-600">
                Ambang Batas (K/N)
              </span>
            </div>
            <p className="text-[10px] text-zinc-400">
              {shamir.avgEntropy !== undefined
                ? `Entropi: ${shamir.avgEntropy} bit/byte (Ideal: ~8.0)`
                : `Minimal ${shamir.k} bagian untuk pulih`}
            </p>
          </div>
        ) : null}

        {/* Kartu 3: Integritas & Kemiripan Data */}
        {fidelity ? (
          <div className="rounded-lg border border-zinc-100 bg-zinc-50/70 p-3 space-y-1">
            <div className="flex items-center justify-between text-zinc-500 text-[11px]">
              <span className="flex items-center gap-1">
                <FileCheck2 className="h-3.5 w-3.5 text-emerald-500" />
                <span>Kemiripan Data</span>
              </span>
              <span
                className={`rounded px-1.5 py-0.2 text-[10px] font-semibold ${
                  fidelity.isExactMatch
                    ? "bg-emerald-100 text-emerald-700"
                    : "bg-red-100 text-red-700"
                }`}
              >
                {fidelity.isExactMatch ? "100% Identik" : "Tidak Cocok"}
              </span>
            </div>
            <div className="flex items-baseline gap-1.5 pt-0.5">
              <span className="text-base font-bold text-zinc-900">
                {fidelity.binary
                  ? `BER: ${fidelity.binary.ber}%`
                  : fidelity.isExactMatch
                  ? "SHA-256 Valid"
                  : "Hash Tidak Cocok"}
              </span>
              <span
                className={`ml-auto text-[11px] font-medium ${
                  fidelity.isExactMatch ? "text-emerald-600" : "text-red-600"
                }`}
              >
                {fidelity.isExactMatch ? "Lossless" : "Terkunci / Rusak"}
              </span>
            </div>
            <p className="text-[10px] text-zinc-400 truncate">
              {fidelity.text
                ? `Levenshtein: ${fidelity.text.distance} · CER: ${fidelity.text.cer}%`
                : fidelity.sha256Recovered
                ? `SHA-256: ${fidelity.sha256Recovered.slice(0, 10)}...`
                : fidelity.isExactMatch
                ? "0 Bit Error"
                : "Data tidak dapat dipulihkan"}
            </p>
          </div>
        ) : null}
      </div>

      {/* Accordion Detail Rumus & Teori */}
      <div className="border-t border-zinc-100 pt-2">
        <button
          type="button"
          onClick={() => setIsOpenDetails(!isOpenDetails)}
          className="flex w-full items-center justify-between py-1 text-[11px] text-zinc-500 hover:text-zinc-800 transition-colors"
        >
          <span>Penjelasan Acuan & Rumus Metrik</span>
          {isOpenDetails ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
        </button>

        {isOpenDetails && (
          <div className="mt-2 space-y-2 rounded-lg bg-zinc-50 p-3 text-[11px] text-zinc-600 leading-relaxed border border-zinc-200/60">
            <div>
              <p className="font-semibold text-zinc-900">1. PSNR & MSE (Fidelitas Steganografi)</p>
              <p className="text-zinc-500 mt-0.5">
                Mengukur rasio daya sinyal maksimum terhadap derau kuadrat rata-rata (MSE) pada kanal R, G, B akibat penyisipan bit LSB.
                Nilai <strong>&gt; 50 dB</strong> membuktikan perubahan pada citra tidak kasatmata oleh mata manusia.
              </p>
            </div>
            <div>
              <p className="font-semibold text-zinc-900">2. Entropi Shannon H(X) (Keacakan Pecahan)</p>
              <p className="text-zinc-500 mt-0.5">
                Mengukur ketidakpastian informasi dalam skala 0 sampai 8.0 bit/byte. Nilai mendekati <strong>8.00</strong> membuktikan pecahan Shamir terdistribusi acak seragam tanpa membocorkan struktur teks atau gambar asli.
              </p>
            </div>
            <div>
              <p className="font-semibold text-zinc-900">3. Bit Error Rate (BER) & Levenshtein Distance</p>
              <p className="text-zinc-500 mt-0.5">
                Mengukur jumlah perbedaan bit (BER) dan jarak edit karakter (Levenshtein) antara data yang diinput dengan data yang dipulihkan.
                Target <strong>BER = 0.00%</strong> dan <strong>Distance = 0</strong> menandakan pemulihan bersifat <em>lossless</em> sempurna.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
