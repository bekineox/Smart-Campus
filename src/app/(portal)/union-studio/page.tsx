import Link from 'next/link';
import { ShieldCheck } from 'lucide-react';

export default function UnionStudioOverviewPage() {
  return (
    <div className="mx-auto max-w-5xl px-6 py-10">
      <div className="rounded-lg border border-border bg-card p-8 shadow-xs">
        <div className="flex items-center gap-3 text-primary">
          <ShieldCheck className="h-6 w-6" aria-hidden="true" />
          <span className="text-xs font-semibold uppercase tracking-wider">
            AMU Student Union Studio · Foundation Ready
          </span>
        </div>
        <h1 className="mt-3 text-2xl font-bold tracking-tight text-foreground">
          Student Union Content Studio
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
          Role-based guard (`UNION_PRESIDENT` &amp; `ADMIN`), Cloudinary media uploader, and Prisma CMS
          endpoints are active for Pages &amp; Photos, Newsroom, Activities, Clubs, Leadership, and
          Scholarships.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/"
            className="inline-flex items-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90"
          >
            Preview Public Homepage
          </Link>
        </div>
      </div>
    </div>
  );
}
