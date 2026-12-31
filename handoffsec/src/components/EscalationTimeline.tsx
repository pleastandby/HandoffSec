import { CheckCircle2, Clock, Send, ShieldAlert, FileCheck2 } from 'lucide-react';

const STAGES = [
  { key: 'Complaint Submitted', label: 'Complaint Submitted', desc: 'Logged & categorized', icon: FileCheck2 },
  { key: 'Sent to Platform Grievance Authority', label: 'Sent to Platform Authority', desc: 'Proof recorded', icon: Send },
  { key: 'Awaiting Platform Response', label: 'Awaiting Response', desc: 'Deadline monitored', icon: Clock },
  { key: 'Government Authority Escalation', label: 'Authority Escalation', desc: 'Authorized review', icon: ShieldAlert },
  { key: 'Resolution', label: 'Resolution', desc: 'Outcome recorded', icon: CheckCircle2 },
];

export function EscalationTimeline({ currentStage, status }: { currentStage: string; status: string }) {
  const activeIdx = Math.max(
    0,
    STAGES.findIndex((s) => s.key === currentStage)
  );
  const isResolved = status === 'Resolved' || status === 'Closed' || currentStage === 'Resolution';

  return (
    <div className="w-full overflow-x-auto pb-2">
      <div className="grid grid-cols-5 min-w-[620px] gap-2 relative">
        {STAGES.map((stage, idx) => {
          const Icon = stage.icon;
          const completed = isResolved ? true : idx < activeIdx;
          const active = !isResolved && idx === activeIdx;
          return (
            <div key={stage.key} className="flex flex-col items-center text-center relative">
              {/* Connector line */}
              {idx > 0 && (
                <div
                  className={`absolute top-5 -left-1/2 w-full h-0.5 -z-0 ${
                    completed || active ? 'bg-[#155EEF]' : 'bg-slate-200'
                  }`}
                />
              )}
              <div
                className={`relative z-10 w-10 h-10 rounded-full flex items-center justify-center border-2 transition-colors ${
                  completed
                    ? 'bg-[#155EEF] border-[#155EEF] text-white'
                    : active
                    ? 'bg-blue-50 border-[#155EEF] text-[#155EEF] ring-4 ring-blue-100'
                    : 'bg-white border-slate-200 text-slate-400'
                }`}
              >
                <Icon className="w-4 h-4" />
              </div>
              <div
                className={`mt-2.5 text-xs font-semibold leading-tight px-1 ${
                  completed || active ? 'text-[#172B4D]' : 'text-slate-400'
                }`}
              >
                {stage.label}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">{stage.desc}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
