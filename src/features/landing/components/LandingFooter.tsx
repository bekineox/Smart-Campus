import Link from 'next/link';
import { SmartCampusLogo } from '@/components/brand/smart-campus-logo';

export function LandingFooter() {
  return (
    <footer className="w-full border-t border-[#E4E7E6] bg-[#FAFAFA]" aria-label="Footer">
      <div className="mx-auto max-w-[1280px] px-4 py-12 sm:px-8">
        <div className="mb-10 grid grid-cols-2 gap-8 md:grid-cols-4">
          <div>
            <h3 className="mb-3 font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#0A0F0E]">
              Student Union
            </h3>
            <ul className="space-y-2.5 text-[13px] text-[#52605C]">
              <li>
                <a href="#campus-pulse" className="transition-colors hover:text-[#0A0F0E]">
                  Live Campus Pulse
                </a>
              </li>
              <li>
                <a href="#events" className="transition-colors hover:text-[#0A0F0E]">
                  Events &amp; Activities
                </a>
              </li>
              <li>
                <a href="#clubs" className="transition-colors hover:text-[#0A0F0E]">
                  Clubs &amp; Societies
                </a>
              </li>
              <li>
                <a href="#student-voice" className="transition-colors hover:text-[#0A0F0E]">
                  Student Voice &amp; Polls
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="mb-3 font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#0A0F0E]">
              Campus Care
            </h3>
            <ul className="space-y-2.5 text-[13px] text-[#52605C]">
              <li>
                <Link href="/student/report-issue" className="transition-colors hover:text-[#0A0F0E]">
                  Report a Campus Issue
                </Link>
              </li>
              <li>
                <a href="#campus-care" className="transition-colors hover:text-[#0A0F0E]">
                  Campus Activity Map
                </a>
              </li>
              <li>
                <a href="#campus-explorer" className="transition-colors hover:text-[#0A0F0E]">
                  Live Issue Board
                </a>
              </li>
              <li>
                <a href="#how-it-works" className="transition-colors hover:text-[#0A0F0E]">
                  Resolution Lifecycle
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="mb-3 font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#0A0F0E]">
              Governance &amp; Help
            </h3>
            <ul className="space-y-2.5 text-[13px] text-[#52605C]">
              <li>
                <a href="#union-reps" className="transition-colors hover:text-[#0A0F0E]">
                  Union Executives &amp; Hours
                </a>
              </li>
              <li>
                <a href="#union-resources" className="transition-colors hover:text-[#0A0F0E]">
                  Constitution &amp; Bylaws
                </a>
              </li>
              <li>
                <a href="#union-resources" className="transition-colors hover:text-[#0A0F0E]">
                  Welfare &amp; Ombuds Desk
                </a>
              </li>
              <li>
                <a href="#union-resources" className="transition-colors hover:text-[#0A0F0E]">
                  Club Funding Guide
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="mb-3 font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#0A0F0E]">
              Portals
            </h3>
            <ul className="space-y-2.5 text-[13px] text-[#52605C]">
              <li>
                <Link href="/login" className="transition-colors hover:text-[#0A0F0E]">
                  Student Portal Sign In
                </Link>
              </li>
              <li>
                <Link href="/register" className="transition-colors hover:text-[#0A0F0E]">
                  Create Student Account
                </Link>
              </li>
              <li>
                <Link href="/login" className="transition-colors hover:text-[#0A0F0E]">
                  Facilities &amp; Staff Desk
                </Link>
              </li>
              <li>
                <Link href="/login" className="transition-colors hover:text-[#0A0F0E]">
                  Union &amp; Admin Console
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="flex flex-col items-center justify-between gap-3 border-t border-[#E4E7E6] pt-6 md:flex-row">
          <div className="flex items-center gap-3">
            <SmartCampusLogo size="sm" tone="primary" subtitle="Student Union Platform" />
            <span className="hidden text-[12px] text-[#667570] sm:inline">
              · Campus life, student advocacy, and facilities transparency.
            </span>
          </div>
          <div className="flex items-center gap-2 rounded-full border border-[#E4E7E6] bg-white px-3 py-1">
            <span className="inline-block h-2 w-2 rounded-full bg-[#10B981]" />
            <span className="font-mono text-[11px] font-medium text-[#0A0F0E]">
              Student Union Digital Hub
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
