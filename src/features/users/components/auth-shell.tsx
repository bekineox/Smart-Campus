import { GraduationCap } from 'lucide-react';

type AuthShellProps = {
  title: string;
  subtitle: string;
  children: React.ReactNode;
};

export function AuthShell({ title, subtitle, children }: AuthShellProps) {
  return (
    <div className="flex min-h-screen bg-background">
      {/* Brand panel */}
      <aside className="hidden w-[440px] flex-col justify-between bg-gradient-to-b from-[#1E6AD8] to-[#145DD0] text-white p-10 lg:flex">
        <div>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-white/20 shadow-xs">
              <GraduationCap className="h-6 w-6 text-white" aria-hidden="true" />
            </div>
            <div>
              <p className="text-lg font-bold text-white">Smart Campus</p>
              <p className="text-[13px] text-blue-50">Issue Reporting Platform</p>
            </div>
          </div>

          <div className="mt-12 space-y-4">
            <h1 className="text-2xl font-bold leading-tight text-white">
              Transparency. Accountability. Faster resolution.
            </h1>
            <p className="text-[14px] leading-relaxed text-blue-50">
              Report campus facility issues, track progress in real time, and help departments
              prioritize based on real student impact.
            </p>
          </div>
        </div>

        <ul className="space-y-3 text-[13px] text-blue-50">
          <li className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-white" aria-hidden="true" />
            Report and monitor campus issues
          </li>
          <li className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-[#86EFAC]" aria-hidden="true" />
            Track status with a clear timeline
          </li>
          <li className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-[#FDE68A]" aria-hidden="true" />
            Community-driven impact indicators
          </li>
        </ul>
      </aside>

      {/* Form panel */}
      <main className="flex flex-1 items-center justify-center p-6">
        <div className="w-full max-w-[400px]">
          <div className="mb-8 flex items-center justify-center gap-3 lg:hidden">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary">
              <GraduationCap className="h-6 w-6 text-white" aria-hidden="true" />
            </div>
            <span className="text-[20px] font-bold text-foreground">Smart Campus</span>
          </div>

          <div className="mb-6">
            <h2 id="auth-title" className="text-[22px] font-bold text-foreground">{title}</h2>
            <p className="mt-1 text-[14px] text-secondary-foreground">{subtitle}</p>
          </div>

          <div aria-labelledby="auth-title" className="rounded-xl border border-border bg-card p-6 shadow-card">{children}</div>
        </div>
      </main>
    </div>
  );
}
