"use client";

import { Settings, GitBranch, RefreshCw } from 'lucide-react';

const NODE_TYPES = [
  {
    category: 'Action',
    label: 'Action',
    description: 'Execute a C# step class',
    icon: Settings,
    color: '#3b82f6',
  },
  {
    category: 'If',
    label: 'If / Condition',
    description: 'Branch based on expression',
    icon: GitBranch,
    color: '#f59e0b',
  },
  {
    category: 'While',
    label: 'While Loop',
    description: 'Repeat while condition is true',
    icon: RefreshCw,
    color: '#10b981',
  },
];

export default function Sidebar() {
  const onDragStart = (event: React.DragEvent, category: string) => {
    event.dataTransfer.setData('application/reactflow', category);
    event.dataTransfer.effectAllowed = 'move';
  };

  return (
    <aside
      style={{
        width: 260,
        minWidth: 260,
        background: '#0f172a',
        borderRight: '1px solid #1e293b',
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        flexShrink: 0,
      }}
    >
      <div style={{ padding: '20px 16px 12px', borderBottom: '1px solid #1e293b' }}>
        <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b', letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: 4 }}>
          Node Library
        </div>
        <div style={{ fontSize: 12, color: '#94a3b8' }}>
          Drag nodes onto the canvas
        </div>
      </div>

      <div style={{ flex: 1, overflow: 'auto', padding: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
        {NODE_TYPES.map((nt) => {
          const Icon = nt.icon;
          return (
            <div
              key={nt.category}
              draggable
              onDragStart={(e) => onDragStart(e, nt.category)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                padding: '12px 14px',
                borderRadius: 10,
                border: '1px solid #1e293b',
                background: '#111827',
                cursor: 'grab',
                transition: 'all 0.15s ease',
              }}
              onMouseEnter={(e) => {
                (e.currentTarget as HTMLDivElement).style.background = '#1e293b';
                (e.currentTarget as HTMLDivElement).style.borderColor = nt.color;
              }}
              onMouseLeave={(e) => {
                (e.currentTarget as HTMLDivElement).style.background = '#111827';
                (e.currentTarget as HTMLDivElement).style.borderColor = '#1e293b';
              }}
            >
              <div
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 8,
                  background: `${nt.color}18`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <Icon size={18} color={nt.color} />
              </div>
              <div>
                <div style={{ fontSize: 13, fontWeight: 600, color: '#e2e8f0' }}>{nt.label}</div>
                <div style={{ fontSize: 11, color: '#64748b', marginTop: 2 }}>{nt.description}</div>
              </div>
            </div>
          );
        })}
      </div>
    </aside>
  );
}
