"use client";

import { memo } from 'react';
import { Handle, Position } from '@xyflow/react';
import { Settings, GitBranch, RefreshCw, Trash2 } from 'lucide-react';
import { useWorkflowStore } from '@/store/workflowStore';

const CATEGORY_CONFIG: Record<string, { color: string; bg: string; label: string; Icon: any }> = {
  Action: { color: '#3b82f6', bg: '#1e3a8a', label: 'ACTION', Icon: Settings },
  If:     { color: '#f59e0b', bg: '#78350f', label: 'CONDITION', Icon: GitBranch },
  While:  { color: '#10b981', bg: '#064e3b', label: 'WHILE LOOP', Icon: RefreshCw },
};

export default memo(function CustomNode({ id, data, selected }: any) {
  const cfg = CATEGORY_CONFIG[data.nodeCategory] || CATEGORY_CONFIG.Action;
  const Icon = cfg.Icon;
  const deleteNode = useWorkflowStore((s) => s.deleteNode);

  return (
    <div
      style={{
        width: 220,
        borderRadius: 10,
        overflow: 'hidden',
        border: selected ? `2px solid ${cfg.color}` : '1px solid #1e293b',
        background: '#111827',
        boxShadow: selected
          ? `0 0 20px ${cfg.color}30, 0 4px 16px rgba(0,0,0,0.4)`
          : '0 4px 16px rgba(0,0,0,0.3)',
        fontFamily: "'Inter', sans-serif",
        transition: 'box-shadow 0.2s, border 0.2s',
      }}
    >
      {/* Header */}
      <div
        style={{
          background: cfg.bg,
          padding: '8px 12px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <Icon size={12} color={cfg.color} />
          <span
            style={{
              fontSize: 10,
              fontWeight: 700,
              color: cfg.color,
              letterSpacing: '0.08em',
              textTransform: 'uppercase' as const,
            }}
          >
            {cfg.label}
          </span>
        </div>
        <button
          onClick={(e) => {
            e.stopPropagation();
            deleteNode(id);
          }}
          style={{
            background: 'transparent',
            border: 'none',
            cursor: 'pointer',
            padding: 2,
            borderRadius: 4,
            display: 'flex',
            alignItems: 'center',
            opacity: 0.5,
            transition: 'opacity 0.15s',
          }}
          onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.opacity = '1'; }}
          onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.opacity = '0.5'; }}
          title="Delete node"
        >
          <Trash2 size={12} color="#ef4444" />
        </button>
      </div>

      {/* Body */}
      <div style={{ padding: '10px 12px' }}>
        <div style={{ fontSize: 13, fontWeight: 600, color: '#e2e8f0', marginBottom: 4 }}>
          {data.label}
        </div>
        <div style={{ fontSize: 11, color: '#64748b', fontFamily: 'monospace' }}>
          {data.nodeCategory === 'Action'
            ? (data.stepType || 'Set C# class →')
            : data.conditionExpression
              ? data.conditionExpression
              : 'Set expression →'}
        </div>
      </div>

      {/* Handles */}
      <Handle
        type="target"
        position={Position.Left}
        style={{
          width: 10,
          height: 10,
          background: '#0f172a',
          border: '2px solid #94a3b8',
        }}
      />

      {data.nodeCategory === 'If' ? (
        <>
          <Handle
            type="source"
            position={Position.Right}
            id="true"
            style={{
              top: '30%',
              width: 10,
              height: 10,
              background: '#0f172a',
              border: '2px solid #10b981',
            }}
          />
          <div style={{ position: 'absolute', right: 18, top: '24%', fontSize: 9, color: '#10b981', fontWeight: 600 }}>
            TRUE
          </div>
          <Handle
            type="source"
            position={Position.Right}
            id="false"
            style={{
              top: '70%',
              width: 10,
              height: 10,
              background: '#0f172a',
              border: '2px solid #ef4444',
            }}
          />
          <div style={{ position: 'absolute', right: 18, top: '64%', fontSize: 9, color: '#ef4444', fontWeight: 600 }}>
            FALSE
          </div>
        </>
      ) : data.nodeCategory === 'While' ? (
        <>
          <Handle
            type="source"
            position={Position.Right}
            id="body"
            style={{
              top: '30%',
              width: 10,
              height: 10,
              background: '#0f172a',
              border: '2px solid #10b981',
            }}
          />
          <div style={{ position: 'absolute', right: 18, top: '24%', fontSize: 9, color: '#10b981', fontWeight: 600 }}>
            BODY
          </div>
          <Handle
            type="source"
            position={Position.Bottom}
            id="next"
            style={{
              width: 10,
              height: 10,
              background: '#0f172a',
              border: '2px solid #94a3b8',
            }}
          />
          <div style={{ position: 'absolute', bottom: -18, left: '50%', transform: 'translateX(-50%)', fontSize: 9, color: '#94a3b8', fontWeight: 600 }}>
            NEXT
          </div>
        </>
      ) : (
        <Handle
          type="source"
          position={Position.Right}
          style={{
            width: 10,
            height: 10,
            background: '#0f172a',
            border: '2px solid #94a3b8',
          }}
        />
      )}
    </div>
  );
});
