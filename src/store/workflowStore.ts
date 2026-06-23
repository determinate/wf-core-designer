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

export type StepType = 'Action' | 'If' | 'While';

export interface WorkflowNodeData extends Record<string, unknown> {
  label: string;
  nodeCategory: StepType;
  stepType: string;       // C# class name e.g. "MyApp.Steps.SendEmail, MyApp"
  inputs?: Record<string, string>;
  outputs?: Record<string, string>;
  cancelCondition?: string;
  conditionExpression?: string; // for If / While
}

export type WorkflowNode = Node<WorkflowNodeData>;

interface WorkflowState {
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
  exportToDSL: () => object;
}

export const useWorkflowStore = create<WorkflowState>((set, get) => ({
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
    set({ edges: addEdge({ ...connection, animated: true, style: { stroke: '#3b82f6' } }, get().edges) });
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

  exportToDSL: () => {
    const { nodes, edges } = get();

    const steps = nodes.map((node) => {
      const outEdges = edges.filter((e) => e.source === node.id);

      const step: Record<string, unknown> = {
        Id: node.id,
        StepType: node.data.stepType || 'MyApp.MyStep, MyApp',
        Name: node.data.label,
      };

      if (node.data.nodeCategory === 'If') {
        step.StepType = 'WorkflowCore.Primitives.If, WorkflowCore';
        if (node.data.conditionExpression) {
          step.Inputs = { Condition: `data.${node.data.conditionExpression}` };
        }
        // True branch
        const trueEdge = outEdges.find((e) => e.sourceHandle === 'true');
        if (trueEdge) {
          step.Do = [[{
            Id: `${node.id}_TrueJump`,
            StepType: 'WorkflowCore.Primitives.Sequence, WorkflowCore',
            NextStepId: trueEdge.target
          }]];
        }
        // Next (false) branch
        const falseEdge = outEdges.find((e) => e.sourceHandle === 'false');
        if (falseEdge) step.NextStepId = falseEdge.target;
        
      } else if (node.data.nodeCategory === 'While') {
        step.StepType = 'WorkflowCore.Primitives.While, WorkflowCore';
        if (node.data.conditionExpression) {
          step.Inputs = { Condition: `data.${node.data.conditionExpression}` };
        }
        // Body branch
        const bodyEdge = outEdges.find((e) => e.sourceHandle === 'body');
        if (bodyEdge) {
          step.Do = [[{
            Id: `${node.id}_BodyJump`,
            StepType: 'WorkflowCore.Primitives.Sequence, WorkflowCore',
            NextStepId: bodyEdge.target
          }]];
        }
        // Next branch
        const nextEdge = outEdges.find((e) => e.sourceHandle === 'next');
        if (nextEdge) step.NextStepId = nextEdge.target;
        
      } else {
        // Action
        const nextEdge = outEdges[0];
        if (nextEdge) step.NextStepId = nextEdge.target;
      }

      if (node.data.inputs && Object.keys(node.data.inputs).length > 0) {
        step.Inputs = { ...(step.Inputs as object || {}), ...node.data.inputs };
      }
      if (node.data.outputs && Object.keys(node.data.outputs).length > 0) {
        step.Outputs = node.data.outputs;
      }
      if (node.data.cancelCondition) {
        step.CancelCondition = node.data.cancelCondition;
      }

      return step;
    });

    return {
      Id: 'GeneratedWorkflow',
      Version: 1,
      Steps: steps,
    };
  },
}));
