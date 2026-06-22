"use client";

import { useWorkflowStore } from '@/store/workflowStore';
import { X, Trash2 } from 'lucide-react';

export default function PropertiesPanel() {
  const { nodes, selectedNodeId, updateNodeData, setSelectedNodeId, deleteNode } = useWorkflowStore();

  const selectedNode = nodes.find((n) => n.id === selectedNodeId);

  if (!selectedNode) return null;

  const { data } = selectedNode;

  const handleChange = (field: string, value: string) => {
    updateNodeData(selectedNode.id, { [field]: value });
  };

  return (
    <aside
      style={{
        width: 300,
        minWidth: 300,
        background: '#0f172a',
        borderLeft: '1px solid #1e293b',
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        flexShrink: 0,
        overflow: 'hidden',
      }}
    >
      {/* Header */}
      <div
        style={{
          padding: '16px',
          borderBottom: '1px solid #1e293b',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <h3 style={{ fontSize: 14, fontWeight: 700, color: '#e2e8f0' }}>Properties</h3>
        <button
          onClick={() => setSelectedNodeId(null)}
          style={{
            background: 'transparent',
            border: 'none',
            cursor: 'pointer',
            color: '#64748b',
            display: 'flex',
            padding: 4,
            borderRadius: 4,
          }}
        >
          <X size={16} />
        </button>
      </div>

      {/* Form */}
      <div style={{ flex: 1, overflow: 'auto', padding: 16, display: 'flex', flexDirection: 'column', gap: 16 }}>
        {/* Step ID */}
        <div>
          <label style={labelStyle}>Step ID</label>
          <input style={inputStyle} value={selectedNode.id} disabled />
        </div>

        {/* Name */}
        <div>
          <label style={labelStyle}>Name</label>
          <input
            style={inputStyle}
            value={data.label || ''}
            onChange={(e) => handleChange('label', e.target.value)}
            placeholder="e.g. Process Order"
          />
        </div>

        {/* Step Type — only for Action nodes */}
        {data.nodeCategory === 'Action' && (
          <div>
            <label style={labelStyle}>Step Type (C# Class)</label>
            <input
              style={inputStyle}
              value={data.stepType || ''}
              onChange={(e) => handleChange('stepType', e.target.value)}
              placeholder="MyApp.Steps.SendEmail, MyApp"
            />
            <div style={{ fontSize: 11, color: '#475569', marginTop: 4 }}>
              Full qualified .NET class name of your step
            </div>
          </div>
        )}

        {/* Condition Expression — for If and While */}
        {(data.nodeCategory === 'If' || data.nodeCategory === 'While') && (
          <div>
            <label style={labelStyle}>
              {data.nodeCategory === 'If' ? 'If Condition' : 'While Condition'}
            </label>
            <input
              style={{ ...inputStyle, fontFamily: 'monospace', fontSize: 12 }}
              value={data.conditionExpression || ''}
              onChange={(e) => handleChange('conditionExpression', e.target.value)}
              placeholder="e.g. IsApproved == true"
            />
          </div>
        )}

        {/* Cancel Condition */}
        <div>
          <label style={labelStyle}>Cancel Condition</label>
          <input
            style={{ ...inputStyle, fontFamily: 'monospace', fontSize: 12 }}
            value={data.cancelCondition || ''}
            onChange={(e) => handleChange('cancelCondition', e.target.value)}
            placeholder="data.Status == 'Cancelled'"
          />
        </div>

        {/* Inputs JSON */}
        <div>
          <label style={labelStyle}>Inputs (JSON)</label>
          <textarea
            style={{ ...inputStyle, height: 80, resize: 'vertical', fontFamily: 'monospace', fontSize: 12 }}
            value={data.inputs ? JSON.stringify(data.inputs, null, 2) : ''}
            onChange={(e) => {
              try {
                const parsed = JSON.parse(e.target.value || '{}');
                updateNodeData(selectedNode.id, { inputs: parsed });
              } catch {
                /* ignore while typing */
              }
            }}
            placeholder='{ "Value1": "data.SomeValue" }'
          />
        </div>

        {/* Outputs JSON */}
        <div>
          <label style={labelStyle}>Outputs (JSON)</label>
          <textarea
            style={{ ...inputStyle, height: 80, resize: 'vertical', fontFamily: 'monospace', fontSize: 12 }}
            value={data.outputs ? JSON.stringify(data.outputs, null, 2) : ''}
            onChange={(e) => {
              try {
                const parsed = JSON.parse(e.target.value || '{}');
                updateNodeData(selectedNode.id, { outputs: parsed });
              } catch {
                /* ignore while typing */
              }
            }}
            placeholder='{ "step.Result": "data.Output" }'
          />
        </div>
      </div>

      {/* Delete button */}
      <div style={{ padding: 16, borderTop: '1px solid #1e293b' }}>
        <button
          onClick={() => deleteNode(selectedNode.id)}
          style={{
            width: '100%',
            padding: '10px',
            borderRadius: 8,
            border: '1px solid #7f1d1d',
            background: '#450a0a',
            color: '#fca5a5',
            cursor: 'pointer',
            fontSize: 13,
            fontWeight: 600,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
            transition: 'background 0.15s',
          }}
          onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.background = '#7f1d1d'; }}
          onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.background = '#450a0a'; }}
        >
          <Trash2 size={14} />
          Delete Node
        </button>
      </div>
    </aside>
  );
}

const labelStyle: React.CSSProperties = {
  fontSize: 11,
  fontWeight: 600,
  color: '#64748b',
  textTransform: 'uppercase',
  letterSpacing: '0.05em',
  marginBottom: 6,
  display: 'block',
};

const inputStyle: React.CSSProperties = {
  width: '100%',
  background: '#111827',
  border: '1px solid #1e293b',
  color: '#e2e8f0',
  padding: '8px 10px',
  borderRadius: 6,
  fontSize: 13,
  fontFamily: "'Inter', sans-serif",
  outline: 'none',
};
