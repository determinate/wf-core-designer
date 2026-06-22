"use client";

import { useEffect, useState } from 'react';
import WorkflowCanvas from '@/components/WorkflowCanvas';
import JournalPanel from '@/components/JournalPanel';
import { useWorkflowStore, WorkflowNode } from '@/store/workflowStore';

// Mock logs for demonstration
const mockLogs = [
  { stepId: 'Step_0', stepName: 'Check Inventory', status: 'Complete', time: '10:00:01' },
  { stepId: 'Step_1', stepName: 'Charge Credit Card', status: 'Complete', time: '10:00:03' },
  { stepId: 'Step_2', stepName: 'Update ERP', status: 'Running', time: '10:00:05' },
];

export default function MonitorPage() {
  const { setNodesAndEdges } = useWorkflowStore();
  const [logs, setLogs] = useState(mockLogs);

  useEffect(() => {
    // Mock the graph structure with statuses
    const nodes: WorkflowNode[] = [
      { id: 'Step_0', type: 'custom', position: { x: 250, y: 50 }, data: { stepType: 'Task', name: 'Check Inventory', status: 'Complete' } },
      { id: 'Step_1', type: 'custom', position: { x: 250, y: 150 }, data: { stepType: 'Task', name: 'Charge Credit Card', status: 'Complete' } },
      { id: 'Step_2', type: 'custom', position: { x: 250, y: 250 }, data: { stepType: 'Task', name: 'Update ERP', status: 'Running' } },
      { id: 'Step_3', type: 'custom', position: { x: 250, y: 350 }, data: { stepType: 'Task', name: 'Send Email', status: 'Pending' } },
    ];

    const edges = [
      { id: 'e0-1', source: 'Step_0', target: 'Step_1', animated: false },
      { id: 'e1-2', source: 'Step_1', target: 'Step_2', animated: true }, // animated to show running
      { id: 'e2-3', source: 'Step_2', target: 'Step_3' },
    ];

    setNodesAndEdges(nodes, edges);

    // Simulate arriving logs
    const timer = setTimeout(() => {
      setLogs((prev) => [
        ...prev,
        { stepId: 'Step_2', stepName: 'Update ERP', status: 'Complete', time: '10:00:10' },
        { stepId: 'Step_3', stepName: 'Send Email', status: 'Running', time: '10:00:11' }
      ]);
      
      // Update node statuses
      const updatedNodes = nodes.map(n => {
        if (n.id === 'Step_2') return { ...n, data: { ...n.data, status: 'Complete' } };
        if (n.id === 'Step_3') return { ...n, data: { ...n.data, status: 'Running' } };
        return n;
      });
      const updatedEdges = edges.map(e => {
        if (e.id === 'e1-2') return { ...e, animated: false };
        if (e.id === 'e2-3') return { ...e, animated: true };
        return e;
      });
      
      setNodesAndEdges(updatedNodes, updatedEdges);
    }, 3000);

    return () => clearTimeout(timer);
  }, [setNodesAndEdges]);

  return (
    <div className="w-full h-full relative">
      <WorkflowCanvas />
      {/* Hide the PropertiesPanel and Sidebar from WorkflowCanvas via CSS if possible, 
          or better yet, we should conditionally render them inside WorkflowCanvas. 
          For simplicity, JournalPanel overlays on the right. */}
      <JournalPanel logs={logs} />
      
      {/* Hide Sidebar via global styles for Monitor view */}
      <style jsx global>{`
        aside:not(.journal-panel) { display: none !important; }
        .react-flow__panel.top-right { display: none !important; }
      `}</style>
    </div>
  );
}
