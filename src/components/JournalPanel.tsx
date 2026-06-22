import { Play, CheckCircle2, XCircle, Clock } from 'lucide-react';

interface JournalEntry {
  stepId: string;
  stepName: string;
  status: string;
  time: string;
}

export default function JournalPanel({ logs }: { logs: JournalEntry[] }) {
  return (
    <div className="glass-panel w-80 h-full border-r-0 rounded-r-none absolute right-0 top-0 flex flex-col shadow-2xl z-10 journal-panel">
      <div className="p-4 border-b border-[var(--border-color)] bg-[rgba(0,0,0,0.2)] rounded-tl-xl">
        <h3 className="text-lg font-semibold flex items-center gap-2">
          <Clock size={18} className="text-[var(--accent-color)]" />
          Execution Journal
        </h3>
        <p className="text-xs text-[var(--text-secondary)] mt-1">
          Live feed of workflow progression
        </p>
      </div>
      
      <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-3">
        {logs.map((log, i) => {
          let color = 'text-[var(--text-secondary)]';
          let Icon = Clock;
          
          if (log.status === 'Complete') {
            color = 'text-[var(--success-color)]';
            Icon = CheckCircle2;
          } else if (log.status === 'Failed') {
            color = 'text-[var(--danger-color)]';
            Icon = XCircle;
          } else if (log.status === 'Running') {
            color = 'text-[var(--accent-color)]';
            Icon = Play;
          }

          return (
            <div key={i} className="flex gap-3 text-sm p-3 rounded bg-[rgba(0,0,0,0.2)] border border-[var(--border-color)]">
              <div className={`mt-0.5 ${color}`}>
                <Icon size={16} />
              </div>
              <div className="flex-1">
                <div className="flex justify-between items-start">
                  <span className="font-semibold">{log.stepName}</span>
                  <span className="text-xs text-[var(--text-secondary)]">{log.time}</span>
                </div>
                <div className="text-xs text-[var(--text-secondary)] mt-1 font-mono">
                  ID: {log.stepId} &bull; {log.status}
                </div>
              </div>
            </div>
          );
        })}
        {logs.length === 0 && (
          <div className="text-center text-[var(--text-secondary)] text-sm py-8">
            Waiting for execution logs...
          </div>
        )}
      </div>
    </div>
  );
}
