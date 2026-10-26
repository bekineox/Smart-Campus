'use client';

import React from 'react';
import { Award, Download } from 'lucide-react';
import { StudentCertificate } from '../types';

interface CertificatesCardProps {
  certificates: StudentCertificate[];
  onSelectCertificate: (cert: StudentCertificate) => void;
}

export function CertificatesCard({
  certificates,
  onSelectCertificate,
}: CertificatesCardProps) {
  return (
    <div className="flex flex-col justify-between rounded-[22px] border border-slate-100 bg-white p-6 sm:p-7 shadow-[0_4px_25px_rgba(0,0,0,0.03)] transition-all hover:shadow-[0_6px_30px_rgba(0,0,0,0.05)]">
      <div>
        <h3 className="text-lg font-bold text-slate-900">Certificates</h3>

        <div className="mt-5 space-y-4">
          {certificates.map((cert) => (
            <div
              key={cert.id}
              className="group flex items-center justify-between rounded-xl p-2 transition-all hover:bg-slate-50/80"
            >
              {/* Left icon + details */}
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-50 text-slate-400 group-hover:bg-emerald-50 group-hover:text-emerald-600 transition-colors">
                  <Award className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <h4 className="text-[13px] font-semibold text-slate-900 truncate leading-snug group-hover:text-emerald-700 transition-colors">
                    {cert.title}
                  </h4>
                  <p className="text-[11px] text-slate-400 font-normal leading-snug mt-0.5">
                    Certificate ID: {cert.certificateId}
                  </p>
                  <p className="text-[11px] text-slate-400 font-normal leading-snug">
                    {cert.issuedDate}
                  </p>
                </div>
              </div>

              {/* Download Action Button */}
              <button
                onClick={() => onSelectCertificate(cert)}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-200/60 hover:text-slate-800 ml-2"
                title="Download certificate"
                aria-label={`Download ${cert.title} certificate`}
              >
                <Download className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
