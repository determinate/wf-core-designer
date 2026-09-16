"use client";

import { memo } from 'react';
import { Handle, Position } from '@xyflow/react';
import { Settings, GitBranch, RefreshCw, Trash2, Box, ArrowRightLeft, ShieldAlert } from 'lucide-react';
import { useWorkflowStore } from '@/store/workflowStore';

const CATEGORY_CONFIG: Record<string, { color: string; bg: string; label: string; Icon: any }> = {
  Action: { color: '#3b82f6', bg: '#1e3a8a', label: 'ACTION', Icon: Settings },
  If:     { color: '#f59e0b', bg: '#78350f', label: 'CONDITION', Icon: GitBranch },
  While:  { color: '#10b981', bg: '#064e3b', label: 'WHILE LOOP', Icon: RefreshCw },
};

const DEFAULT_CATEGORY = { color: '#6366f1', bg: '#312e81', label: 'STEP', Icon: Box };

export default memo(function CustomNode({ id, data, selected }: any) {
  const safeData = data || {};
  const rawCategory = safeData.nodeCategory || 'Action';
  const cfg = CATEGORY_CONFIG[rawCategory] || DEFAULT_CATEGORY;
  const Icon = cfg.Icon;
  const deleteNode = useWorkflowStore((s) => s.deleteNode);

  // Derive step display name and subtitle safely
  const labelText = safeData.label || safeData.name || id || 'Step';
  
  // For action steps, extract short C# class name for concise display
  let shortStepType = '';
  if (safeData.stepType && typeof safeData.stepType === 'string') {
    const raw = safeData.stepType.trim();
    const withoutAssembly = raw.split(',')[0].trim();
    const parts = withoutAssembly.split('.');
    shortStepType = parts[parts.length - 1] || raw;
  }

  const inputCount = safeData.inputs && typeof safeData.inputs === 'object' ? Object.keys(safeData.inputs).length : 0;
  const outputCount = safeData.outputs && typeof safeData.outputs === 'object' ? Object.keys(safeData.outputs).length : 0;
  const hasCancel = Boolean(safeData.cancelCondition);
  const status = safeData.status as string | undefined;

  const statusColors: Record<string, string> = {
    Complete: '#10b981',
    Running: '#3b82f6',
    Pending: '#6b7280',
    Failed: '#ef4444',
  };

  return (
    <div
      style={{
        width: 230,
        borderRadius: 10,
        overflow: 'hidden',
        border: selected ? `2px solid ${cfg.color}` : '1px solid #1e293b',
        background: '#111827',
        boxShadow: selected
          ? `0 0 20px ${cfg.color}35, 0 6px 20px rgba(0,0,0,0.5)`
          : '0 4px 16px rgba(0,0,0,0.35)',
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
          <Icon size={13} color={cfg.color} />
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

        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          {status && (
            <span
              style={{
                fontSize: 9,
                fontWeight: 700,
                padding: '2px 6px',
                borderRadius: 999,
                background: `${statusColors[status] || '#6b7280'}22`,
                color: statusColors[status] || '#6b7280',
                border: `1px solid ${statusColors[status] || '#6b7280'}44`,
              }}
            >
              {status}
            </span>
          )}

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
              opacity: 0.6,
              transition: 'opacity 0.15s',
            }}
            onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.opacity = '1'; }}
            onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.opacity = '0.6'; }}
            title="Delete node"
          >
            <Trash2 size={12} color="#ef4444" />
          </button>
        </div>
      </div>

      {/* Body */}
      <div style={{ padding: '10px 12px' }}>
        <div
          style={{
            fontSize: 13,
            fontWeight: 600,
            color: '#f1f5f9',
            marginBottom: 4,
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
          title={labelText}
        >
          {labelText}
        </div>

        <div
          style={{
            fontSize: 11,
            color: '#94a3b8',
            fontFamily: 'monospace',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
          title={safeData.stepType || safeData.conditionExpression || ''}
        >
          {rawCategory === 'Action'
            ? (shortStepType ? shortStepType : safeData.stepType ? safeData.stepType : 'Set C# class →')
            : safeData.conditionExpression
              ? `if (${safeData.conditionExpression})`
              : 'Set expression →'}
        </div>

        {/* Footer badges for metadata */}
        {(inputCount > 0 || outputCount > 0 || hasCancel) && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              marginTop: 8,
              paddingTop: 6,
              borderTop: '1px solid #1e293b',
              fontSize: 10,
              color: '#64748b',
            }}
          >
            {inputCount > 0 && (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 2 }} title={`${inputCount} inputs`}>
                <ArrowRightLeft size={10} color="#38bdf8" />
                <span>{inputCount} in</span>
              </span>
            )}
            {outputCount > 0 && (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 2 }} title={`${outputCount} outputs`}>
                <ArrowRightLeft size={10} color="#a855f7" />
                <span>{outputCount} out</span>
              </span>
            )}
            {hasCancel && (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 2 }} title="Cancel condition set">
                <ShieldAlert size={10} color="#f59e0b" />
                <span>cancel</span>
              </span>
            )}
          </div>
        )}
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

      {rawCategory === 'If' ? (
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
      ) : rawCategory === 'While' ? (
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

