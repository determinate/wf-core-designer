import { create } from 'zustand';
import {
  Connection,
  Edge,
  EdgeChange,
  Node,
  NodeChange,
  addEdge,
  OnNodesChange,
  OnEdgesChange,
  OnConnect,
  applyNodeChanges,
  applyEdgeChanges,
} from '@xyflow/react';
import {
  WorkflowMetadata,
  parseWorkflowDSL,
  exportWorkflowDSL,
  layoutNodesDAG,
} from '@/utils/workflowDsl';

export type StepType = 'Action' | 'If' | 'While';

export interface WorkflowNodeData extends Record<string, unknown> {
  label?: string;
  name?: string;
  nodeCategory?: StepType;
  stepType?: string;       // C# class name e.g. "MyApp.Steps.SendEmail, MyApp"
  inputs?: Record<string, string>;
  outputs?: Record<string, string>;
  cancelCondition?: string;
  conditionExpression?: string; // for If / While
  errorBehavior?: string;
  retryInterval?: string;
  saga?: boolean;
  proceedOnCancel?: boolean;
  status?: string;        // for monitoring
}

export type WorkflowNode = Node<WorkflowNodeData>;

interface WorkflowState {
  workflowMeta: WorkflowMetadata;
  nodes: WorkflowNode[];
  edges: Edge[];
  selectedNodeId: string | null;

  onNodesChange: OnNodesChange<WorkflowNode>;
  onEdgesChange: OnEdgesChange;
  onConnect: OnConnect;
  addNode: (node: WorkflowNode) => void;
  deleteNode: (id: string) => void;
  updateNodeData: (id: string, data: Partial<WorkflowNodeData>) => void;
  setSelectedNodeId: (id: string | null) => void;
  setNodesAndEdges: (nodes: WorkflowNode[], edges: Edge[]) => void;
  setWorkflowMeta: (meta: Partial<WorkflowMetadata>) => void;
  
  importFromDSL: (content: string) => { success: boolean; error?: string; stepCount?: number };
  exportToDSL: (format?: 'json' | 'yaml') => string;
  exportToDSLObject: () => object;
  autoLayout: () => void;
  clearCanvas: () => void;
}

const initialMeta: WorkflowMetadata = {
  id: 'MyWorkflow',
  version: 1,
  description: '',
  dataType: '',
};

export const useWorkflowStore = create<WorkflowState>((set, get) => ({
  workflowMeta: initialMeta,
  nodes: [],
  edges: [],
  selectedNodeId: null,

  onNodesChange: (changes: NodeChange<WorkflowNode>[]) => {
    set({ nodes: applyNodeChanges(changes, get().nodes) });
  },

  onEdgesChange: (changes: EdgeChange[]) => {
    set({ edges: applyEdgeChanges(changes, get().edges) });
  },

  onConnect: (connection: Connection) => {
    set({
      edges: addEdge(
        {
          ...connection,
          animated: true,
          style: { stroke: '#3b82f6' },
        },
        get().edges
      ),
    });
  },

  addNode: (node: WorkflowNode) => {
    set({ nodes: [...get().nodes, node] });
  },

  deleteNode: (id: string) => {
    set({
      nodes: get().nodes.filter((n) => n.id !== id),
      edges: get().edges.filter((e) => e.source !== id && e.target !== id),
      selectedNodeId: get().selectedNodeId === id ? null : get().selectedNodeId,
    });
  },

  updateNodeData: (id: string, data: Partial<WorkflowNodeData>) => {
    set({
      nodes: get().nodes.map((node) => {
        if (node.id === id) {
          return { ...node, data: { ...node.data, ...data } };
        }
        return node;
      }),
    });
  },

  setSelectedNodeId: (id: string | null) => {
    set({ selectedNodeId: id });
  },

  setNodesAndEdges: (nodes: WorkflowNode[], edges: Edge[]) => {
    set({ nodes, edges });
  },

  setWorkflowMeta: (meta: Partial<WorkflowMetadata>) => {
    set({ workflowMeta: { ...get().workflowMeta, ...meta } });
  },

  importFromDSL: (content: string) => {
    try {
      const { metadata, nodes, edges } = parseWorkflowDSL(content);
      set({
        workflowMeta: metadata,
        nodes,
        edges,
        selectedNodeId: null,
      });
      return { success: true, stepCount: nodes.length };
    } catch (err: any) {
      return { success: false, error: err.message || String(err) };
    }
  },

  exportToDSL: (format: 'json' | 'yaml' = 'json') => {
    const { workflowMeta, nodes, edges } = get();
    return exportWorkflowDSL(workflowMeta, nodes, edges, format);
  },

  exportToDSLObject: () => {
    const { workflowMeta, nodes, edges } = get();
    const jsonStr = exportWorkflowDSL(workflowMeta, nodes, edges, 'json');
    return JSON.parse(jsonStr);
  },

  autoLayout: () => {
    const { nodes, edges } = get();
    const newNodes = nodes.map((n) => ({ ...n, position: { ...n.position } }));
    layoutNodesDAG(newNodes, edges);
    set({ nodes: newNodes });
  },

  clearCanvas: () => {
    set({
      workflowMeta: { id: 'NewWorkflow', version: 1, description: '', dataType: '' },
      nodes: [],
      edges: [],
      selectedNodeId: null,
    });
  },
}));

