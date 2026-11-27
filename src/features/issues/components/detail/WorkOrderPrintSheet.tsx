import { formatIssueTicketId } from '@/lib/design-system';
import { getSlaInfo } from '@/features/issues/utils/sla';
import type { IssueDetailData } from './types';

function formatDateTime(dateString: string) {
  return new Date(dateString).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function WorkOrderPrintSheet({ issue }: { issue: IssueDetailData }) {
  const ticketId = formatIssueTicketId(issue.id, issue.category);
  const sla = getSlaInfo({
    status: issue.status,
    priority: issue.priority,
    createdAt: issue.createdAt,
    updatedAt: issue.updatedAt,
  });
  const hasCoordinates =
    typeof issue.latitude === 'number' &&
    typeof issue.longitude === 'number' &&
    Number.isFinite(issue.latitude) &&
    Number.isFinite(issue.longitude);
  const gpsUrl = hasCoordinates
    ? `https://www.google.com/maps?q=${encodeURIComponent(`${issue.latitude},${issue.longitude}`)}`
    : null;
  const photos = issue.images ?? [];

  return (
    <section
      aria-label="Printable Field Work Order"
      className="hidden print:block space-y-5 bg-white text-slate-900"
    >
      {/* Header */}
      <div className="flex items-start justify-between border-b-2 border-slate-900 pb-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500">
            Smart Campus Facilities · Field Work Order
          </p>
          <h1 className="mt-1 text-xl font-bold text-slate-950">{issue.title}</h1>
        </div>
        <div className="text-right">
          <p className="font-mono text-base font-bold text-slate-950">{ticketId}</p>
          <p className="text-[11px] text-slate-600">
            Printed {new Date().toLocaleDateString()}
          </p>
        </div>
      </div>

      {/* Key Operational Grid */}
      <div className="grid grid-cols-2 gap-3 rounded border border-slate-300 p-3 text-[12px]">
        <div>
          <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">
            Location
          </span>
          <span className="font-semibold text-slate-900">{issue.location}</span>
        </div>
        <div>
          <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">
            GPS Pin
          </span>
          {hasCoordinates ? (
            <span className="font-mono text-[11px] text-slate-900">
              {issue.latitude!.toFixed(5)}, {issue.longitude!.toFixed(5)}{' '}
              {gpsUrl ? `(${gpsUrl})` : ''}
            </span>
          ) : (
            <span className="text-slate-600">No GPS pin recorded</span>
          )}
        </div>

        <div>
          <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">
            Priority &amp; Status
          </span>
          <span className="font-semibold text-slate-900">
            {issue.priority ?? 'MEDIUM'} · {issue.status.replaceAll('_', ' ')}
          </span>
        </div>
        <div>
          <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">
            SLA Target
          </span>
          <span className="font-semibold text-slate-900">
            {sla.statusText} (Due {sla.dueLabel})
          </span>
        </div>

        <div>
          <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">
            Department &amp; Lead Technician
          </span>
          <span className="font-semibold text-slate-900">
            {issue.assignedDepartment?.name ?? 'Unassigned'} ·{' '}
            {issue.assignedStaff?.name ?? 'Unassigned'}
          </span>
          {issue.helpers && issue.helpers.length > 0 && (
            <span className="mt-0.5 block text-[11px] text-slate-700">
              Assisting Crew: {issue.helpers.map((h) => h.user.name).join(', ')}
            </span>
          )}
        </div>
        <div>
          <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">
            Category &amp; Affected Students
          </span>
          <span className="font-semibold text-slate-900 capitalize">
            {issue.category.replaceAll('_', ' ').toLowerCase()} ·{' '}
            {issue.affectedStudentsCount} affected
          </span>
        </div>

        <div>
          <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">
            Reported By
          </span>
          <span className="text-slate-900">
            {issue.author?.name ?? 'Student'}
            {issue.author?.email ? ` (${issue.author.email})` : ''}
          </span>
        </div>
        <div>
          <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">
            Reported At
          </span>
          <span className="text-slate-900">{formatDateTime(issue.createdAt)}</span>
        </div>
      </div>

      {/* Description */}
      <div className="rounded border border-slate-300 p-3">
        <h2 className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-600">
          Reported Problem Description
        </h2>
        <p className="whitespace-pre-wrap text-[12.5px] leading-relaxed text-slate-900">
          {issue.description}
        </p>
      </div>

      {/* Reference Evidence Photos */}
      {(photos.length > 0 || issue.afterImageUrl) && (
        <div className="space-y-2">
          <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
            Attached Reference Photos
          </h2>
          <div className="grid grid-cols-2 gap-3">
            {photos.slice(0, 2).map((img, idx) => (
              <figure
                key={img.public_id || idx}
                className="overflow-hidden rounded border border-slate-300"
              >
                <img
                  src={img.secure_url}
                  alt={`Before evidence ${idx + 1}`}
                  className="h-44 w-full object-cover"
                />
                <figcaption className="border-t border-slate-200 px-2 py-1 text-[10px] font-semibold uppercase text-slate-600">
                  Before Evidence #{idx + 1}
                </figcaption>
              </figure>
            ))}
            {issue.afterImageUrl && (
              <figure className="overflow-hidden rounded border border-slate-300">
                <img
                  src={issue.afterImageUrl}
                  alt="Completion proof"
                  className="h-44 w-full object-cover"
                />
                <figcaption className="border-t border-slate-200 px-2 py-1 text-[10px] font-semibold uppercase text-slate-600">
                  Completion Proof
                </figcaption>
              </figure>
            )}
          </div>
        </div>
      )}

      {/* Field Sign-off */}
      <div className="rounded border border-slate-300 p-3 space-y-4">
        <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
          Field Technician Notes &amp; Sign-Off
        </h2>
        <div className="space-y-4 pt-1 text-[11px] text-slate-700">
          <div className="border-b border-dashed border-slate-400 pb-4">Work Performed / Materials Used:</div>
          <div className="border-b border-dashed border-slate-400 pb-4" />
          <div className="grid grid-cols-3 gap-4 pt-2">
            <div className="border-t border-slate-400 pt-1">Technician Signature</div>
            <div className="border-t border-slate-400 pt-1">Date / Time Completed</div>
            <div className="border-t border-slate-400 pt-1">Verification Photo Taken (Y/N)</div>
          </div>
        </div>
      </div>
    </section>
  );
}
