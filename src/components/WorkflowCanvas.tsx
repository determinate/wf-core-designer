"use client";

import { useCallback, useRef, useState, DragEvent, ChangeEvent } from 'react';
import {
  ReactFlow,
  Controls,
  Background,
  ReactFlowProvider,
  Panel,
  MiniMap,
  BackgroundVariant,
} from '@xyflow/react';
import { useWorkflowStore, StepType, WorkflowNode } from '@/store/workflowStore';
import CustomNode from './CustomNode';
import Sidebar from './Sidebar';
import PropertiesPanel from './PropertiesPanel';
import {
  Download,
  Upload,
  ArrowLeft,
  LayoutGrid,
  FileCode2,
  Copy,
  Check,
  X,
  Settings2,
  Trash,
  ChevronDown,
  Sparkles,
  FileText,
} from 'lucide-react';

const nodeTypes = {
  custom: CustomNode,
};

let idCounter = 1;
const getId = () => `Step_${idCounter++}`;

const SAMPLE_WORKFLOWS: Record<string, string> = {
  conditional: JSON.stringify(
    {
      Id: 'ApprovalWorkflow',
      Version: 1,
      Description: 'Approval process with conditional branching',
      DataType: 'MyApp.Models.OrderData, MyApp',
      Steps: [
        {
          Id: 'ValidateOrder',
          StepType: 'MyApp.Steps.ValidateOrder, MyApp',
          Name: 'Validate Order',
          NextStepId: 'CheckApproval',
        },
        {
          Id: 'CheckApproval',
          StepType: 'WorkflowCore.Primitives.If, WorkflowCore',
          Name: 'Requires Approval?',
          Inputs: { Condition: 'data.Amount > 1000' },
          Do: [
            [
              {
                Id: 'CheckApproval_TrueJump',
                StepType: 'WorkflowCore.Primitives.Sequence, WorkflowCore',
                NextStepId: 'ManagerApproval',
              },
            ],
          ],
          NextStepId: 'AutoProcess',
        },
        {
          Id: 'ManagerApproval',
          StepType: 'MyApp.Steps.ManagerApproval, MyApp',
          Name: 'Manager Approval',
          NextStepId: 'SendReceipt',
        },
        {
          Id: 'AutoProcess',
          StepType: 'MyApp.Steps.AutoProcess, MyApp',
          Name: 'Auto Process',
          NextStepId: 'SendReceipt',
        },
        {
          Id: 'SendReceipt',
          StepType: 'MyApp.Steps.SendReceipt, MyApp',
          Name: 'Send Confirmation Receipt',
        },
      ],
    },
    null,
    2
  ),
  loop: `Id: WhileLoopSaga
Version: 1
Description: Polls external job status in a while loop
Steps:
  - Id: InitJob
    StepType: MyApp.Steps.InitJob, MyApp
    Name: Initialize Job
    NextStepId: PollLoop
  - Id: PollLoop
    StepType: WorkflowCore.Primitives.While, WorkflowCore
    Name: While Job Pending
    Inputs:
      Condition: data.IsFinished == false
    Do:
      - - Id: PollLoop_BodyJump
          StepType: WorkflowCore.Primitives.Sequence, WorkflowCore
          NextStepId: CheckJobStatus
    NextStepId: FinalizeJob
  - Id: CheckJobStatus
    StepType: MyApp.Steps.CheckJobStatus, MyApp
    Name: Check Job Status
  - Id: FinalizeJob
    StepType: MyApp.Steps.FinalizeJob, MyApp
    Name: Finalize & Notify`,
};

function Canvas() {
  const reactFlowWrapper = useRef<HTMLDivElement>(null);
  const [reactFlowInstance, setReactFlowInstance] = useState<any>(null);
  const [showImportModal, setShowImportModal] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [exportFormat, setExportFormat] = useState<'json' | 'yaml'>('json');
  const [importText, setImportText] = useState('');
  const [importError, setImportError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [exportDropdownOpen, setExportDropdownOpen] = useState(false);

  const {
    nodes,
    edges,
    workflowMeta,
    onNodesChange,
    onEdgesChange,
    onConnect,
    addNode,
    setSelectedNodeId,
    selectedNodeId,
    setWorkflowMeta,
    importFromDSL,
    exportToDSL,
    autoLayout,
    clearCanvas,
  } = useWorkflowStore();

  const onDragOver = useCallback((event: DragEvent) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
  }, []);

  const onDrop = useCallback(
    (event: DragEvent) => {
      event.preventDefault();

      const category = event.dataTransfer.getData('application/reactflow');
      if (!category || !reactFlowInstance) return;

      const position = reactFlowInstance.screenToFlowPosition({
        x: event.clientX,
        y: event.clientY,
      });

      const labels: Record<string, string> = {
        Action: 'New Action',
        If: 'Condition',
        While: 'While Loop',
      };

      const newNodeId = getId();
      const newNode: WorkflowNode = {
        id: newNodeId,
        type: 'custom',
        position,
        data: {
          label: labels[category] || 'New Step',
          nodeCategory: category as StepType,
          stepType: category === 'If' ? 'WorkflowCore.Primitives.If, WorkflowCore' : category === 'While' ? 'WorkflowCore.Primitives.While, WorkflowCore' : '',
        },
      };

      addNode(newNode);
      setSelectedNodeId(newNodeId);
    },
    [reactFlowInstance, addNode, setSelectedNodeId]
  );

  const onNodeClick = (_: any, node: WorkflowNode) => {
    setSelectedNodeId(node.id);
  };

  const onPaneClick = () => {
    setSelectedNodeId(null);
    setExportDropdownOpen(false);
  };

  const handleDownload = (format: 'json' | 'yaml') => {
    const content = exportToDSL(format);
    const mimeType = format === 'json' ? 'application/json' : 'text/yaml';
    const filename = `${workflowMeta.id || 'workflow'}.${format === 'json' ? 'json' : 'yaml'}`;
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setExportDropdownOpen(false);
  };

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleImportSubmit = () => {
    if (!importText.trim()) {
      setImportError('Please enter or upload workflow definition content.');
      return;
    }
    const result = importFromDSL(importText);
    if (result.success) {
      setShowImportModal(false);
      setImportText('');
      setImportError(null);
      setTimeout(() => {
        if (reactFlowInstance) reactFlowInstance.fitView({ padding: 0.2, duration: 400 });
      }, 100);
    } else {
      setImportError(result.error || 'Failed to parse workflow definition.');
    }
  };

  const handleFileUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const content = ev.target?.result as string;
      if (content) {
        setImportText(content);
        setImportError(null);
      }
    };
    reader.readAsText(file);
  };

  const handlePublish = async () => {
    const apiUrl = localStorage.getItem('wf_api_url');
    if (!apiUrl) {
      alert('Please configure Backend Web API URL on the dashboard first.');
      return;
    }
    const jsonStr = exportToDSL('json');
    try {
      const res = await fetch(`${apiUrl}/api/workflows`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: jsonStr,
      });
      if (res.ok) alert('Workflow published successfully!');
      else alert('Publish failed: ' + res.statusText);
    } catch (e) {
      alert('Network Error: ' + e);
    }
  };

  return (
    <div
      ref={reactFlowWrapper}
      style={{
        display: 'flex',
        width: '100%',
        height: '100%',
        position: 'relative',
      }}
    >
      <Sidebar />

      <div style={{ flex: 1, height: '100%', position: 'relative' }}>
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          onInit={setReactFlowInstance}
          onDrop={onDrop}
          onDragOver={onDragOver}
          onNodeClick={onNodeClick}
          onPaneClick={onPaneClick}
          nodeTypes={nodeTypes}
          fitView
          deleteKeyCode={['Backspace', 'Delete']}
          style={{ background: '#0b1120' }}
        >
          <Background color="#1e293b" variant={BackgroundVariant.Dots} gap={20} size={1} />
          <Controls
            style={{
              background: '#111827',
              border: '1px solid #1e293b',
              borderRadius: 8,
              overflow: 'hidden',
            }}
          />
          <MiniMap
            style={{
              background: '#111827',
              border: '1px solid #1e293b',
              borderRadius: 8,
            }}
            maskColor="rgba(11, 17, 32, 0.75)"
            nodeColor="#3b82f6"
          />

          {/* Top Left Toolbar */}
          <Panel position="top-left">
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                background: '#111827',
                border: '1px solid #1e293b',
                borderRadius: 8,
                padding: '6px 12px',
                boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
              }}
            >
              <a
                href="/"
                style={{
                  color: '#94a3b8',
                  display: 'flex',
                  alignItems: 'center',
                  textDecoration: 'none',
                }}
                title="Back to Dashboard"
              >
                <ArrowLeft size={16} />
              </a>

              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <input
                  type="text"
                  value={workflowMeta.id}
                  onChange={(e) => setWorkflowMeta({ id: e.target.value })}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: '#f8fafc',
                    fontSize: 13,
                    fontWeight: 700,
                    outline: 'none',
                    width: 140,
                  }}
                  title="Workflow ID"
                />
                <span
                  style={{
                    fontSize: 10,
                    fontWeight: 600,
                    padding: '2px 6px',
                    borderRadius: 4,
                    background: '#1e293b',
                    color: '#38bdf8',
                  }}
                >
                  v{workflowMeta.version}
                </span>
              </div>

              <button
                onClick={() => setShowSettingsModal(true)}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: '#64748b',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  padding: 3,
                  borderRadius: 4,
                }}
                title="Workflow Settings"
              >
                <Settings2 size={15} />
              </button>
            </div>
          </Panel>

          {/* Top Right Actions */}
          <Panel position="top-right">
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                position: 'relative',
              }}
            >
              {/* Auto-Layout button */}
              <button
                onClick={() => {
                  autoLayout();
                  setTimeout(() => reactFlowInstance?.fitView({ padding: 0.2, duration: 300 }), 50);
                }}
                style={actionButtonStyle}
                title="Auto-organize DAG layout"
              >
                <LayoutGrid size={14} color="#38bdf8" />
                <span>Auto-Layout</span>
              </button>

              {/* Import button */}
              <button
                onClick={() => {
                  setImportError(null);
                  setShowImportModal(true);
                }}
                style={actionButtonStyle}
              >
                <Upload size={14} color="#a855f7" />
                <span>Import JSON / YAML</span>
              </button>

              {/* Export split dropdown */}
              <div style={{ position: 'relative' }}>
                <div style={{ display: 'flex' }}>
                  <button
                    onClick={() => setShowExportModal(true)}
                    style={{
                      ...actionButtonStyle,
                      borderTopRightRadius: 0,
                      borderBottomRightRadius: 0,
                      borderRight: 'none',
                    }}
                  >
                    <Download size={14} color="#10b981" />
                    <span>Export</span>
                  </button>
                  <button
                    onClick={() => setExportDropdownOpen(!exportDropdownOpen)}
                    style={{
                      ...actionButtonStyle,
                      padding: '7px 8px',
                      borderTopLeftRadius: 0,
                      borderBottomLeftRadius: 0,
                    }}
                  >
                    <ChevronDown size={14} />
                  </button>
                </div>

                {exportDropdownOpen && (
                  <div
                    style={{
                      position: 'absolute',
                      right: 0,
                      top: '100%',
                      marginTop: 6,
                      background: '#111827',
                      border: '1px solid #1e293b',
                      borderRadius: 8,
                      width: 170,
                      boxShadow: '0 10px 25px rgba(0,0,0,0.5)',
                      zIndex: 100,
                      overflow: 'hidden',
                    }}
                  >
                    <button
                      onClick={() => handleDownload('json')}
                      style={dropdownItemStyle}
                    >
                      <FileCode2 size={14} color="#38bdf8" />
                      Download JSON
                    </button>
                    <button
                      onClick={() => handleDownload('yaml')}
                      style={dropdownItemStyle}
                    >
                      <FileText size={14} color="#f59e0b" />
                      Download YAML
                    </button>
                    <button
                      onClick={() => {
                        setShowExportModal(true);
                        setExportDropdownOpen(false);
                      }}
                      style={dropdownItemStyle}
                    >
                      <Sparkles size={14} color="#a855f7" />
                      Preview & Copy DSL
                    </button>
                  </div>
                )}
              </div>

              {/* Publish button */}
              <button
                onClick={handlePublish}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '7px 14px',
                  borderRadius: 8,
                  border: 'none',
                  background: '#10b981',
                  color: '#fff',
                  cursor: 'pointer',
                  fontSize: 12,
                  fontWeight: 600,
                  transition: 'background 0.15s',
                }}
                onMouseEnter={(e) => {
                  (e.currentTarget as HTMLButtonElement).style.background = '#059669';
                }}
                onMouseLeave={(e) => {
                  (e.currentTarget as HTMLButtonElement).style.background = '#10b981';
                }}
              >
                <Upload size={14} />
                Publish
              </button>

              {/* Clear Canvas */}
              <button
                onClick={() => {
                  if (nodes.length > 0 && confirm('Clear canvas and reset workflow?')) {
                    clearCanvas();
                  }
                }}
                style={{
                  ...actionButtonStyle,
                  padding: '7px 9px',
                  color: '#ef4444',
                }}
                title="Clear Canvas"
              >
                <Trash size={14} />
              </button>
            </div>
          </Panel>
        </ReactFlow>
      </div>

      {selectedNodeId && <PropertiesPanel />}

      {/* IMPORT MODAL */}
      {showImportModal && (
        <div style={modalOverlayStyle}>
          <div style={modalBoxStyle}>
            <div style={modalHeaderStyle}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Upload size={18} color="#a855f7" />
                <h3 style={{ fontSize: 16, fontWeight: 700, color: '#f8fafc' }}>
                  Import Workflow (JSON / YAML)
                </h3>
              </div>
              <button onClick={() => setShowImportModal(false)} style={modalCloseBtnStyle}>
                <X size={18} />
              </button>
            </div>

            <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <label style={{ fontSize: 12, color: '#94a3b8', fontWeight: 600 }}>
                  Upload File or Paste Definition:
                </label>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <label
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      fontSize: 11,
                      padding: '4px 8px',
                      borderRadius: 6,
                      background: '#1e293b',
                      color: '#38bdf8',
                      cursor: 'pointer',
                      border: '1px solid #334155',
                    }}
                  >
                    <Upload size={12} />
                    Browse .json / .yaml
                    <input
                      type="file"
                      accept=".json,.yaml,.yml"
                      style={{ display: 'none' }}
                      onChange={handleFileUpload}
                    />
                  </label>

                  <select
                    onChange={(e) => {
                      if (e.target.value && SAMPLE_WORKFLOWS[e.target.value]) {
                        setImportText(SAMPLE_WORKFLOWS[e.target.value]);
                        setImportError(null);
                      }
                    }}
                    defaultValue=""
                    style={{
                      background: '#1e293b',
                      border: '1px solid #334155',
                      color: '#e2e8f0',
                      fontSize: 11,
                      padding: '4px 8px',
                      borderRadius: 6,
                      outline: 'none',
                    }}
                  >
                    <option value="" disabled>
                      Load Sample...
                    </option>
                    <option value="conditional">Conditional Approval (JSON)</option>
                    <option value="loop">While Loop Saga (YAML)</option>
                  </select>
                </div>
              </div>

              <textarea
                style={{
                  width: '100%',
                  height: 240,
                  background: '#0b1120',
                  border: '1px solid #1e293b',
                  borderRadius: 8,
                  padding: 12,
                  color: '#e2e8f0',
                  fontFamily: 'monospace',
                  fontSize: 12,
                  resize: 'vertical',
                  outline: 'none',
                }}
                value={importText}
                onChange={(e) => {
                  setImportText(e.target.value);
                  setImportError(null);
                }}
                placeholder="Paste WorkflowCore JSON or YAML definition here..."
              />

              {importError && (
                <div
                  style={{
                    background: '#450a0a',
                    border: '1px solid #7f1d1d',
                    color: '#fca5a5',
                    padding: '8px 12px',
                    borderRadius: 6,
                    fontSize: 12,
                  }}
                >
                  {importError}
                </div>
              )}
            </div>

            <div style={modalFooterStyle}>
              <button
                onClick={() => setShowImportModal(false)}
                style={{ ...actionButtonStyle, background: '#1e293b' }}
              >
                Cancel
              </button>
              <button
                onClick={handleImportSubmit}
                style={{
                  ...actionButtonStyle,
                  background: '#a855f7',
                  borderColor: '#9333ea',
                  color: '#fff',
                }}
              >
                Import & Auto-Layout
              </button>
            </div>
          </div>
        </div>
      )}

      {/* EXPORT & PREVIEW MODAL */}
      {showExportModal && (
        <div style={modalOverlayStyle}>
          <div style={{ ...modalBoxStyle, width: 680 }}>
            <div style={modalHeaderStyle}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <FileCode2 size={18} color="#10b981" />
                <h3 style={{ fontSize: 16, fontWeight: 700, color: '#f8fafc' }}>
                  Export Workflow Definition
                </h3>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div style={{ display: 'flex', background: '#0b1120', borderRadius: 6, padding: 2, border: '1px solid #1e293b' }}>
                  <button
                    onClick={() => setExportFormat('json')}
                    style={{
                      padding: '3px 10px',
                      borderRadius: 4,
                      fontSize: 11,
                      fontWeight: 600,
                      border: 'none',
                      cursor: 'pointer',
                      background: exportFormat === 'json' ? '#2563eb' : 'transparent',
                      color: exportFormat === 'json' ? '#fff' : '#94a3b8',
                    }}
                  >
                    JSON
                  </button>
                  <button
                    onClick={() => setExportFormat('yaml')}
                    style={{
                      padding: '3px 10px',
                      borderRadius: 4,
                      fontSize: 11,
                      fontWeight: 600,
                      border: 'none',
                      cursor: 'pointer',
                      background: exportFormat === 'yaml' ? '#f59e0b' : 'transparent',
                      color: exportFormat === 'yaml' ? '#fff' : '#94a3b8',
                    }}
                  >
                    YAML
                  </button>
                </div>

                <button onClick={() => setShowExportModal(false)} style={modalCloseBtnStyle}>
                  <X size={18} />
                </button>
              </div>
            </div>

            <div style={{ padding: 20 }}>
              <pre
                style={{
                  background: '#0b1120',
                  border: '1px solid #1e293b',
                  borderRadius: 8,
                  padding: 14,
                  color: '#e2e8f0',
                  fontFamily: 'monospace',
                  fontSize: 12,
                  maxHeight: 340,
                  overflow: 'auto',
                  lineHeight: 1.5,
                }}
              >
                {exportToDSL(exportFormat)}
              </pre>
            </div>

            <div style={modalFooterStyle}>
              <button
                onClick={() => handleCopy(exportToDSL(exportFormat))}
                style={{ ...actionButtonStyle, background: '#1e293b' }}
              >
                {copied ? <Check size={14} color="#10b981" /> : <Copy size={14} />}
                {copied ? 'Copied!' : 'Copy to Clipboard'}
              </button>

              <button
                onClick={() => handleDownload(exportFormat)}
                style={{
                  ...actionButtonStyle,
                  background: '#10b981',
                  borderColor: '#059669',
                  color: '#fff',
                }}
              >
                <Download size={14} />
                Download .{exportFormat}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* WORKFLOW SETTINGS MODAL */}
      {showSettingsModal && (
        <div style={modalOverlayStyle}>
          <div style={modalBoxStyle}>
            <div style={modalHeaderStyle}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Settings2 size={18} color="#38bdf8" />
                <h3 style={{ fontSize: 16, fontWeight: 700, color: '#f8fafc' }}>
                  Workflow Metadata Settings
                </h3>
              </div>
              <button onClick={() => setShowSettingsModal(false)} style={modalCloseBtnStyle}>
                <X size={18} />
              </button>
            </div>

            <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label style={settingsLabelStyle}>Workflow ID</label>
                <input
                  style={settingsInputStyle}
                  value={workflowMeta.id}
                  onChange={(e) => setWorkflowMeta({ id: e.target.value })}
                  placeholder="e.g. OrderProcessingWorkflow"
                />
              </div>

              <div>
                <label style={settingsLabelStyle}>Version</label>
                <input
                  type="number"
                  style={settingsInputStyle}
                  value={workflowMeta.version}
                  onChange={(e) => setWorkflowMeta({ version: parseInt(e.target.value) || 1 })}
                />
              </div>

              <div>
                <label style={settingsLabelStyle}>Description</label>
                <input
                  style={settingsInputStyle}
                  value={workflowMeta.description || ''}
                  onChange={(e) => setWorkflowMeta({ description: e.target.value })}
                  placeholder="Brief summary of what this workflow does..."
                />
              </div>

              <div>
                <label style={settingsLabelStyle}>Data Type (C# Class)</label>
                <input
                  style={{ ...settingsInputStyle, fontFamily: 'monospace' }}
                  value={workflowMeta.dataType || ''}
                  onChange={(e) => setWorkflowMeta({ dataType: e.target.value })}
                  placeholder="e.g. MyApp.Models.MyWorkflowData, MyApp"
                />
              </div>

              <div>
                <label style={settingsLabelStyle}>Default Error Behavior</label>
                <select
                  style={settingsInputStyle}
                  value={workflowMeta.defaultErrorBehavior || ''}
                  onChange={(e) => setWorkflowMeta({ defaultErrorBehavior: e.target.value || undefined })}
                >
                  <option value="">None (Standard Default)</option>
                  <option value="Retry">Retry</option>
                  <option value="Suspend">Suspend</option>
                  <option value="Terminate">Terminate</option>
                  <option value="Compensate">Compensate</option>
                </select>
              </div>

              <div>
                <label style={settingsLabelStyle}>Default Error Retry Interval</label>
                <input
                  style={{ ...settingsInputStyle, fontFamily: 'monospace' }}
                  value={workflowMeta.defaultErrorRetryInterval || ''}
                  onChange={(e) => setWorkflowMeta({ defaultErrorRetryInterval: e.target.value || undefined })}
                  placeholder="00:00:30 (hh:mm:ss)"
                />
              </div>
            </div>

            <div style={modalFooterStyle}>
              <button
                onClick={() => setShowSettingsModal(false)}
                style={{
                  ...actionButtonStyle,
                  background: '#2563eb',
                  borderColor: '#1d4ed8',
                  color: '#fff',
                }}
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function WorkflowCanvas() {
  return (
    <ReactFlowProvider>
      <Canvas />
    </ReactFlowProvider>
  );
}

const actionButtonStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 6,
  padding: '7px 12px',
  borderRadius: 8,
  border: '1px solid #1e293b',
  background: '#111827',
  color: '#e2e8f0',
  cursor: 'pointer',
  fontSize: 12,
  fontWeight: 600,
  transition: 'all 0.15s',
};

const dropdownItemStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 8,
  width: '100%',
  padding: '10px 14px',
  background: 'transparent',
  border: 'none',
  color: '#e2e8f0',
  fontSize: 12,
  fontWeight: 500,
  cursor: 'pointer',
  textAlign: 'left',
  transition: 'background 0.15s',
};

const modalOverlayStyle: React.CSSProperties = {
  position: 'fixed',
  inset: 0,
  background: 'rgba(0, 0, 0, 0.75)',
  backdropFilter: 'blur(4px)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  zIndex: 1000,
};

const modalBoxStyle: React.CSSProperties = {
  width: 580,
  maxWidth: '90vw',
  background: '#111827',
  border: '1px solid #1e293b',
  borderRadius: 12,
  boxShadow: '0 20px 50px rgba(0,0,0,0.6)',
  overflow: 'hidden',
  display: 'flex',
  flexDirection: 'column',
};

const modalHeaderStyle: React.CSSProperties = {
  padding: '16px 20px',
  borderBottom: '1px solid #1e293b',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
};

const modalFooterStyle: React.CSSProperties = {
  padding: '14px 20px',
  borderTop: '1px solid #1e293b',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'flex-end',
  gap: 10,
  background: '#0f172a',
};

const modalCloseBtnStyle: React.CSSProperties = {
  background: 'transparent',
  border: 'none',
  color: '#64748b',
  cursor: 'pointer',
  padding: 4,
  display: 'flex',
};

const settingsLabelStyle: React.CSSProperties = {
  fontSize: 11,
  fontWeight: 600,
  color: '#94a3b8',
  textTransform: 'uppercase',
  letterSpacing: '0.05em',
  marginBottom: 6,
  display: 'block',
};

const settingsInputStyle: React.CSSProperties = {
  width: '100%',
  background: '#0b1120',
  border: '1px solid #1e293b',
  color: '#f8fafc',
  padding: '8px 12px',
  borderRadius: 6,
  fontSize: 13,
  outline: 'none',
};

