import Link from 'next/link';
import { SmartCampusLogo } from '@/components/brand/smart-campus-logo';

export function LandingFooter() {
  return (
    <footer className="mt-12 w-full border-t border-[#D7E7DE] bg-white" aria-label="Footer">
      <div className="mx-auto max-w-[1440px] px-4 py-12 sm:px-8">
        <div className="mb-10 grid grid-cols-2 gap-8 md:grid-cols-4">
          <div>
            <h3 className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-[#235347]">
              Student Union
            </h3>
            <ul className="space-y-2 text-[13px] text-[#3E5C50]">
              <li>
                <a href="#campus-pulse" className="rounded-sm hover:text-[#0F6B5B]">
                  Live Campus Pulse
                </a>
              </li>
              <li>
                <a href="#events" className="rounded-sm hover:text-[#0F6B5B]">
                  Events &amp; Activities
                </a>
              </li>
              <li>
                <a href="#clubs" className="rounded-sm hover:text-[#0F6B5B]">
                  Clubs &amp; Societies
                </a>
              </li>
              <li>
                <a href="#student-voice" className="rounded-sm hover:text-[#0F6B5B]">
                  Student Voice &amp; Polls
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-[#235347]">
              Campus Care
            </h3>
            <ul className="space-y-2 text-[13px] text-[#3E5C50]">
              <li>
                <Link href="/student/report-issue" className="rounded-sm hover:text-[#0F6B5B]">
                  Report a Campus Issue
                </Link>
              </li>
              <li>
                <a href="#campus-care" className="rounded-sm hover:text-[#0F6B5B]">
                  Campus Activity Map
                </a>
              </li>
              <li>
                <a href="#campus-explorer" className="rounded-sm hover:text-[#0F6B5B]">
                  Live Issue Board
                </a>
              </li>
              <li>
                <a href="#how-it-works" className="rounded-sm hover:text-[#0F6B5B]">
                  Resolution Lifecycle
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-[#235347]">
              Governance &amp; Help
            </h3>
            <ul className="space-y-2 text-[13px] text-[#3E5C50]">
              <li>
                <a href="#union-reps" className="rounded-sm hover:text-[#0F6B5B]">
                  Union Executives &amp; Hours
                </a>
              </li>
              <li>
                <a href="#union-resources" className="rounded-sm hover:text-[#0F6B5B]">
                  Constitution &amp; Bylaws
                </a>
              </li>
              <li>
                <a href="#union-resources" className="rounded-sm hover:text-[#0F6B5B]">
                  Welfare &amp; Ombuds Desk
                </a>
              </li>
              <li>
                <a href="#union-resources" className="rounded-sm hover:text-[#0F6B5B]">
                  Club Funding Guide
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-[#235347]">
              Portals
            </h3>
            <ul className="space-y-2 text-[13px] text-[#3E5C50]">
              <li>
                <Link href="/login" className="rounded-sm hover:text-[#0F6B5B]">
                  Student Portal Sign In
                </Link>
              </li>
              <li>
                <Link href="/register" className="rounded-sm hover:text-[#0F6B5B]">
                  Create Student Account
                </Link>
              </li>
              <li>
                <Link href="/login" className="rounded-sm hover:text-[#0F6B5B]">
                  Facilities &amp; Staff Desk
                </Link>
              </li>
              <li>
                <Link href="/login" className="rounded-sm hover:text-[#0F6B5B]">
                  Union &amp; Admin Console
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="flex flex-col items-center justify-between gap-3 border-t border-[#D7E7DE] pt-6 md:flex-row">
          <div className="flex items-center gap-3">
            <SmartCampusLogo size="sm" tone="primary" subtitle="Student Union Platform" />
            <span className="hidden text-[12px] text-[#3E5C50] sm:inline">
              · Campus life, student advocacy, and facilities transparency.
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-block h-2 w-2 rounded-full bg-[#1CA88A]" />
            <span className="text-[11px] font-semibold text-[#235347]">
              Student Union Digital Hub
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
