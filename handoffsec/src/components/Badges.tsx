export function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    Resolved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    Closed: 'bg-slate-100 text-slate-600 border-slate-200',
    Pending: 'bg-amber-50 text-amber-700 border-amber-200',
    'Awaiting platform': 'bg-orange-50 text-orange-700 border-orange-200',
    'Under review': 'bg-blue-50 text-[#155EEF] border-blue-200',
    Escalated: 'bg-red-50 text-red-700 border-red-200',
  };
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border whitespace-nowrap ${styles[status] || styles.Closed}`}>
      <span
        className={`w-1.5 h-1.5 rounded-full mr-1.5 ${
          status === 'Resolved'
            ? 'bg-emerald-500'
            : status === 'Escalated'
            ? 'bg-red-500'
            : status === 'Under review'
            ? 'bg-[#155EEF]'
            : status === 'Closed'
            ? 'bg-slate-400'
            : 'bg-amber-500'
        }`}
      />
      {status}
    </span>
  );
}

export function PriorityBadge({ priority }: { priority: string }) {
  const styles: Record<string, string> = {
    Critical: 'bg-red-50 text-red-700 border-red-200',
    High: 'bg-orange-50 text-orange-700 border-orange-200',
    Medium: 'bg-blue-50 text-[#155EEF] border-blue-200',
    Low: 'bg-slate-100 text-slate-600 border-slate-200',
  };
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium border whitespace-nowrap ${styles[priority] || styles.Low}`}>
      {priority}
    </span>
  );
}

export function SeverityBadge({ severity }: { severity: string }) {
  const styles: Record<string, string> = {
    Critical: 'bg-red-50 text-red-700 border-red-200',
    High: 'bg-orange-50 text-orange-700 border-orange-200',
    Medium: 'bg-amber-50 text-amber-700 border-amber-200',
    Info: 'bg-blue-50 text-[#155EEF] border-blue-200',
  };
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${styles[severity] || styles.Info}`}>
      {severity}
    </span>
  );
}

export function formatDate(dateStr?: string | null) {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function formatDateTime(dateStr?: string | null) {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}
