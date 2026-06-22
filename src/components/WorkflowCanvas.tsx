"use client";

import { useCallback, useRef, useState, DragEvent } from 'react';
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
import { Download, Upload, ArrowLeft } from 'lucide-react';

const nodeTypes = {
  custom: CustomNode,
};

let id = 0;
const getId = () => `Step_${id++}`;

function Canvas() {
  const reactFlowWrapper = useRef<HTMLDivElement>(null);
  const [reactFlowInstance, setReactFlowInstance] = useState<any>(null);
  const {
    nodes,
    edges,
    onNodesChange,
    onEdgesChange,
    onConnect,
    addNode,
    setSelectedNodeId,
    exportToDSL,
    selectedNodeId,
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
          stepType: '',
        },
      };

      addNode(newNode);
      setSelectedNodeId(newNodeId);
    },
    [reactFlowInstance, addNode, setSelectedNodeId],
  );

  const onNodeClick = (_: any, node: WorkflowNode) => {
    setSelectedNodeId(node.id);
  };

  const onPaneClick = () => {
    setSelectedNodeId(null);
  };

  const handleExport = () => {
    const dsl = exportToDSL();
    const jsonStr = JSON.stringify(dsl, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'workflow.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handlePublish = async () => {
    const apiUrl = localStorage.getItem('wf_api_url');
    if (!apiUrl) {
      alert('Set Backend Web API URL on the dashboard first.');
      return;
    }
    const dsl = exportToDSL();
    try {
      const res = await fetch(`${apiUrl}/api/workflows`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(dsl),
      });
      if (res.ok) alert('Published successfully!');
      else alert('Publish failed: ' + res.statusText);
    } catch (e) {
      alert('Error: ' + e);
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

          {/* Top toolbar */}
          <Panel position="top-left">
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                background: '#111827',
                border: '1px solid #1e293b',
                borderRadius: 8,
                padding: '6px 12px',
              }}
            >
              <a
                href="/"
                style={{
                  color: '#94a3b8',
                  display: 'flex',
                  alignItems: 'center',
                  textDecoration: 'none',
                  marginRight: 8,
                }}
              >
                <ArrowLeft size={16} />
              </a>
              <span style={{ fontSize: 13, fontWeight: 600, color: '#e2e8f0' }}>Untitled Workflow</span>
              <span style={{ fontSize: 11, color: '#f59e0b', marginLeft: 8 }}>● Draft</span>
            </div>
          </Panel>

          <Panel position="top-right">
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
              }}
            >
              <button
                onClick={handleExport}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '7px 14px',
                  borderRadius: 8,
                  border: '1px solid #1e293b',
                  background: '#111827',
                  color: '#e2e8f0',
                  cursor: 'pointer',
                  fontSize: 12,
                  fontWeight: 600,
                  transition: 'background 0.15s',
                }}
                onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.background = '#1e293b'; }}
                onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.background = '#111827'; }}
              >
                <Download size={14} />
                Export JSON
              </button>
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
                onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.background = '#059669'; }}
                onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.background = '#10b981'; }}
              >
                <Upload size={14} />
                Publish
              </button>
            </div>
          </Panel>
        </ReactFlow>
      </div>

      {selectedNodeId && <PropertiesPanel />}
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
