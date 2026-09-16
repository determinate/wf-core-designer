"use client";

import { useState } from 'react';
import { useWorkflowStore, StepType } from '@/store/workflowStore';
import { X, Trash2, ChevronDown, ChevronRight, Check, AlertCircle } from 'lucide-react';

const COMMON_PRESETS = [
  { label: 'Custom Step...', value: '' },
  { label: 'Delay (Primitive)', value: 'WorkflowCore.Primitives.Delay, WorkflowCore' },
  { label: 'Sequence (Primitive)', value: 'WorkflowCore.Primitives.Sequence, WorkflowCore' },
  { label: 'Send Email Example', value: 'MyApp.Steps.SendEmail, MyApp' },
  { label: 'Process Payment Example', value: 'MyApp.Steps.ProcessPayment, MyApp' },
  { label: 'Log Message Example', value: 'MyApp.Steps.LogMessage, MyApp' },
];

export default function PropertiesPanel() {
  const { nodes, selectedNodeId, updateNodeData, setSelectedNodeId, deleteNode } = useWorkflowStore();
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [inputJsonError, setInputJsonError] = useState<string | null>(null);
  const [outputJsonError, setOutputJsonError] = useState<string | null>(null);

  const selectedNode = nodes.find((n) => n.id === selectedNodeId);

  if (!selectedNode) return null;

  const data = selectedNode.data || {};
  const nodeCategory: StepType = data.nodeCategory || 'Action';

  const handleChange = (field: string, value: any) => {
    updateNodeData(selectedNode.id, { [field]: value });
  };

  const handleCategoryChange = (newCat: StepType) => {
    let defaultStepType = data.stepType;
    if (newCat === 'If') {
      defaultStepType = 'WorkflowCore.Primitives.If, WorkflowCore';
    } else if (newCat === 'While') {
      defaultStepType = 'WorkflowCore.Primitives.While, WorkflowCore';
    } else if (defaultStepType?.includes('Primitives.')) {
      defaultStepType = '';
    }
    updateNodeData(selectedNode.id, {
      nodeCategory: newCat,
      stepType: defaultStepType,
    });
  };

  return (
    <aside
      style={{
        width: 320,
        minWidth: 320,
        background: '#0f172a',
        borderLeft: '1px solid #1e293b',
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        flexShrink: 0,
        overflow: 'hidden',
        zIndex: 20,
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
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <h3 style={{ fontSize: 14, fontWeight: 700, color: '#e2e8f0' }}>Step Properties</h3>
          <span
            style={{
              fontSize: 10,
              fontWeight: 700,
              padding: '2px 8px',
              borderRadius: 4,
              background: '#1e293b',
              color: '#94a3b8',
              textTransform: 'uppercase',
            }}
          >
            {nodeCategory}
          </span>
        </div>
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
          <input style={{ ...inputStyle, opacity: 0.7, cursor: 'not-allowed' }} value={selectedNode.id} disabled />
        </div>

        {/* Step Type Category Switcher */}
        <div>
          <label style={labelStyle}>Category</label>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6 }}>
            {(['Action', 'If', 'While'] as StepType[]).map((cat) => {
              const isActive = nodeCategory === cat;
              return (
                <button
                  key={cat}
                  onClick={() => handleCategoryChange(cat)}
                  style={{
                    padding: '6px 8px',
                    borderRadius: 6,
                    fontSize: 11,
                    fontWeight: 600,
                    cursor: 'pointer',
                    border: isActive ? '1px solid #3b82f6' : '1px solid #1e293b',
                    background: isActive ? '#1e3a8a' : '#111827',
                    color: isActive ? '#93c5fd' : '#94a3b8',
                    transition: 'all 0.15s',
                  }}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>

        {/* Step Name / Label */}
        <div>
          <label style={labelStyle}>Name / Display Title</label>
          <input
            style={inputStyle}
            value={data.label || ''}
            onChange={(e) => handleChange('label', e.target.value)}
            placeholder="e.g. Process Order"
          />
        </div>

        {/* Step Type — for Action nodes */}
        {nodeCategory === 'Action' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
              <label style={{ ...labelStyle, marginBottom: 0 }}>Step Type (C# Class)</label>
              <select
                style={{
                  background: '#111827',
                  border: '1px solid #1e293b',
                  color: '#94a3b8',
                  fontSize: 10,
                  borderRadius: 4,
                  padding: '2px 4px',
                  outline: 'none',
                }}
                onChange={(e) => {
                  if (e.target.value) handleChange('stepType', e.target.value);
                }}
                defaultValue=""
              >
                {COMMON_PRESETS.map((p) => (
                  <option key={p.label} value={p.value}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>
            <input
              style={{ ...inputStyle, fontFamily: 'monospace', fontSize: 12 }}
              value={data.stepType || ''}
              onChange={(e) => handleChange('stepType', e.target.value)}
              placeholder="MyApp.Steps.SendEmail, MyApp"
            />
            <div style={{ fontSize: 10, color: '#64748b', marginTop: 4 }}>
              Fully qualified .NET class and assembly name
            </div>
          </div>
        )}

        {/* Condition Expression — for If and While */}
        {(nodeCategory === 'If' || nodeCategory === 'While') && (
          <div>
            <label style={labelStyle}>
              {nodeCategory === 'If' ? 'If Expression' : 'While Condition'}
            </label>
            <input
              style={{ ...inputStyle, fontFamily: 'monospace', fontSize: 12 }}
              value={data.conditionExpression || ''}
              onChange={(e) => handleChange('conditionExpression', e.target.value)}
              placeholder="e.g. IsApproved == true or Status == 'OK'"
            />
            <div style={{ fontSize: 10, color: '#64748b', marginTop: 4 }}>
              Evaluated against workflow data model
            </div>
          </div>
        )}

        {/* Cancel Condition */}
        <div>
          <label style={labelStyle}>Cancel Condition (Optional)</label>
          <input
            style={{ ...inputStyle, fontFamily: 'monospace', fontSize: 12 }}
            value={data.cancelCondition || ''}
            onChange={(e) => handleChange('cancelCondition', e.target.value)}
            placeholder="data.IsCancelled == true"
          />
        </div>

        {/* Inputs JSON */}
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
            <label style={{ ...labelStyle, marginBottom: 0 }}>Inputs (JSON)</label>
            {inputJsonError ? (
              <span style={{ fontSize: 10, color: '#ef4444', display: 'flex', alignItems: 'center', gap: 2 }}>
                <AlertCircle size={10} /> Invalid JSON
              </span>
            ) : data.inputs && Object.keys(data.inputs).length > 0 ? (
              <span style={{ fontSize: 10, color: '#10b981', display: 'flex', alignItems: 'center', gap: 2 }}>
                <Check size={10} /> Valid
              </span>
            ) : null}
          </div>
          <textarea
            style={{
              ...inputStyle,
              height: 80,
              resize: 'vertical',
              fontFamily: 'monospace',
              fontSize: 11,
              borderColor: inputJsonError ? '#ef4444' : '#1e293b',
            }}
            defaultValue={data.inputs ? JSON.stringify(data.inputs, null, 2) : ''}
            key={`inputs_${selectedNode.id}`}
            onBlur={(e) => {
              const val = e.target.value.trim();
              if (!val) {
                setInputJsonError(null);
                handleChange('inputs', undefined);
                return;
              }
              try {
                const parsed = JSON.parse(val);
                setInputJsonError(null);
                handleChange('inputs', parsed);
              } catch (err: any) {
                setInputJsonError(err.message || 'Invalid JSON syntax');
              }
            }}
            placeholder='{ "Value1": "data.SomeValue" }'
          />
        </div>

        {/* Outputs JSON */}
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
            <label style={{ ...labelStyle, marginBottom: 0 }}>Outputs (JSON)</label>
            {outputJsonError ? (
              <span style={{ fontSize: 10, color: '#ef4444', display: 'flex', alignItems: 'center', gap: 2 }}>
                <AlertCircle size={10} /> Invalid JSON
              </span>
            ) : data.outputs && Object.keys(data.outputs).length > 0 ? (
              <span style={{ fontSize: 10, color: '#10b981', display: 'flex', alignItems: 'center', gap: 2 }}>
                <Check size={10} /> Valid
              </span>
            ) : null}
          </div>
          <textarea
            style={{
              ...inputStyle,
              height: 80,
              resize: 'vertical',
              fontFamily: 'monospace',
              fontSize: 11,
              borderColor: outputJsonError ? '#ef4444' : '#1e293b',
            }}
            defaultValue={data.outputs ? JSON.stringify(data.outputs, null, 2) : ''}
            key={`outputs_${selectedNode.id}`}
            onBlur={(e) => {
              const val = e.target.value.trim();
              if (!val) {
                setOutputJsonError(null);
                handleChange('outputs', undefined);
                return;
              }
              try {
                const parsed = JSON.parse(val);
                setOutputJsonError(null);
                handleChange('outputs', parsed);
              } catch (err: any) {
                setOutputJsonError(err.message || 'Invalid JSON syntax');
              }
            }}
            placeholder='{ "step.Result": "data.Output" }'
          />
        </div>

        {/* Advanced Settings Accordion */}
        <div style={{ borderTop: '1px solid #1e293b', paddingTop: 12 }}>
          <button
            onClick={() => setShowAdvanced(!showAdvanced)}
            style={{
              background: 'transparent',
              border: 'none',
              cursor: 'pointer',
              color: '#94a3b8',
              fontSize: 12,
              fontWeight: 600,
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              width: '100%',
              padding: '4px 0',
            }}
          >
            {showAdvanced ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
            Advanced Workflow Settings
          </button>

          {showAdvanced && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 12 }}>
              {/* Error Behavior */}
              <div>
                <label style={labelStyle}>Error Behavior</label>
                <select
                  style={inputStyle}
                  value={data.errorBehavior || ''}
                  onChange={(e) => handleChange('errorBehavior', e.target.value || undefined)}
                >
                  <option value="">Default (Workflow level)</option>
                  <option value="Retry">Retry</option>
                  <option value="Suspend">Suspend</option>
                  <option value="Terminate">Terminate</option>
                  <option value="Compensate">Compensate</option>
                </select>
              </div>

              {/* Retry Interval */}
              <div>
                <label style={labelStyle}>Retry Interval (TimeSpan)</label>
                <input
                  style={{ ...inputStyle, fontFamily: 'monospace', fontSize: 12 }}
                  value={data.retryInterval || ''}
                  onChange={(e) => handleChange('retryInterval', e.target.value || undefined)}
                  placeholder="00:00:30 (hh:mm:ss)"
                />
              </div>

              {/* Checkboxes */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, color: '#cbd5e1', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={Boolean(data.saga)}
                    onChange={(e) => handleChange('saga', e.target.checked)}
                  />
                  <span>Enable Saga Container</span>
                </label>

                <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, color: '#cbd5e1', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={Boolean(data.proceedOnCancel)}
                    onChange={(e) => handleChange('proceedOnCancel', e.target.checked)}
                  />
                  <span>Proceed on Cancel</span>
                </label>
              </div>
            </div>
          )}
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

