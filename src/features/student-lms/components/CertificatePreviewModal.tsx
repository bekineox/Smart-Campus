'use client';

import React from 'react';
import { X, Award, Download, Printer, CheckCircle2, ShieldCheck } from 'lucide-react';
import { StudentCertificate } from '../types';

interface CertificatePreviewModalProps {
  certificate: StudentCertificate | null;
  studentName: string;
  onClose: () => void;
}

export function CertificatePreviewModal({
  certificate,
  studentName,
  onClose,
}: CertificatePreviewModalProps) {
  if (!certificate) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in-50">
      <div className="relative w-full max-w-2xl rounded-[24px] bg-white p-6 sm:p-8 shadow-2xl animate-in zoom-in-95">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute right-5 top-5 flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-400 hover:bg-slate-200 hover:text-slate-800 transition-colors"
          aria-label="Close modal"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Certificate Frame */}
        <div className="rounded-2xl border-4 border-double border-slate-200 bg-gradient-to-b from-amber-50/40 via-white to-slate-50/50 p-8 text-center relative overflow-hidden shadow-inner">
          {/* Subtle Watermark Seal */}
          <div className="pointer-events-none absolute -bottom-10 -right-10 opacity-10">
            <Award className="h-64 w-64 text-slate-900" />
          </div>

          <div className="flex flex-col items-center">
            {/* Top Emblem */}
            <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 ring-8 ring-emerald-50/50">
              <Award className="h-7 w-7" />
            </div>

            <span className="text-[11px] font-extrabold uppercase tracking-widest text-emerald-800">
              Smart Campus Academic Board
            </span>
            <h2 className="text-xl font-bold tracking-tight text-slate-900 mt-1">
              Certificate of Academic Excellence
            </h2>

            <p className="text-xs text-slate-400 mt-4">This is proudly presented to</p>
            <h3 className="text-2xl font-bold text-slate-900 mt-1 border-b-2 border-emerald-500/40 pb-1 px-4 inline-block">
              {studentName}
            </h3>

            <p className="text-xs text-slate-500 mt-4 max-w-md leading-relaxed">
              For distinguished completion and demonstrated mastery in the university curriculum for
            </p>

            <h4 className="text-lg font-bold text-emerald-900 mt-2">
              {certificate.title}
            </h4>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-6 border-t border-slate-200/80 pt-4 text-left text-xs">
              <div>
                <span className="text-[10px] text-slate-400 block font-mono">CERTIFICATE ID</span>
                <span className="font-mono font-bold text-slate-800">{certificate.certificateId}</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 block font-mono">DATE OF ISSUANCE</span>
                <span className="font-semibold text-slate-800">{certificate.issuedDate}</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 block font-mono">HONORS / GRADE</span>
                <span className="font-semibold text-emerald-700">{certificate.grade}</span>
              </div>
            </div>

            <div className="mt-4 flex items-center gap-1.5 text-[11px] text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Cryptographically verified on Smart Campus ledger</span>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            onClick={handlePrint}
            className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
          >
            <Printer className="h-4 w-4" />
            Print Certificate
          </button>
          <button
            onClick={onClose}
            className="flex items-center gap-1.5 rounded-xl bg-slate-900 px-5 py-2.5 text-xs font-semibold text-white hover:bg-emerald-600 transition-colors shadow-sm"
          >
            <Download className="h-4 w-4" />
            Download PDF
          </button>
        </div>
      </div>
    </div>
  );
}
