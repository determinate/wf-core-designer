import { Edge } from '@xyflow/react';
import YAML from 'yaml';
import { WorkflowNode, WorkflowNodeData, StepType } from '@/store/workflowStore';

export interface WorkflowMetadata {
  id: string;
  version: number;
  description?: string;
  dataType?: string;
  defaultErrorBehavior?: string;
  defaultErrorRetryInterval?: string;
}

export interface WorkflowCoreStepSource {
  Id: string;
  StepType?: string;
  Name?: string;
  CancelCondition?: string;
  ErrorBehavior?: string;
  RetryInterval?: string;
  Saga?: boolean;
  ProceedOnCancel?: boolean;
  NextStepId?: string;
  Inputs?: Record<string, unknown>;
  Outputs?: Record<string, string>;
  SelectNextStep?: Record<string, string>;
  Do?: WorkflowCoreStepSource[][];
  CompensateWith?: WorkflowCoreStepSource[];
  [key: string]: unknown;
}

export interface WorkflowCoreDefinitionSource {
  Id?: string;
  Version?: number;
  Description?: string;
  DataType?: string;
  DefaultErrorBehavior?: string;
  DefaultErrorRetryInterval?: string;
  Steps?: WorkflowCoreStepSource[];
  [key: string]: unknown;
}

/**
 * Parses JSON or YAML WorkflowCore definition and converts it to nodes & edges with auto-layout.
 */
export function parseWorkflowDSL(rawText: string): {
  metadata: WorkflowMetadata;
  nodes: WorkflowNode[];
  edges: Edge[];
} {
  if (!rawText || typeof rawText !== 'string' || !rawText.trim()) {
    throw new Error('Provided workflow content is empty.');
  }

  let def: WorkflowCoreDefinitionSource;
  try {
    // Attempt JSON parse first
    def = JSON.parse(rawText);
  } catch {
    try {
      // Fallback to YAML parse
      def = YAML.parse(rawText) as WorkflowCoreDefinitionSource;
    } catch (yamlErr: any) {
      throw new Error(`Failed to parse as JSON or YAML: ${yamlErr.message || yamlErr}`);
    }
  }

  if (!def || typeof def !== 'object') {
    throw new Error('Invalid workflow definition format.');
  }

  const metadata: WorkflowMetadata = {
    id: def.Id || 'ImportedWorkflow',
    version: typeof def.Version === 'number' ? def.Version : 1,
    description: def.Description || '',
    dataType: def.DataType || '',
    defaultErrorBehavior: def.DefaultErrorBehavior,
    defaultErrorRetryInterval: def.DefaultErrorRetryInterval,
  };

  const stepsList: WorkflowCoreStepSource[] = Array.isArray(def.Steps) ? def.Steps : [];
  const nodesMap = new Map<string, WorkflowNode>();
  const rawEdges: { source: string; target: string; sourceHandle?: string; label?: string; style?: object }[] = [];

  // Recursive collector for steps including Do branches and CompensateWith
  function collectSteps(step: WorkflowCoreStepSource) {
    if (!step || !step.Id) return;

    const stepId = String(step.Id);
    if (!nodesMap.has(stepId)) {
      // Resilient step type detection
      const rawStepType = step.StepType ? String(step.StepType).trim() : '';
      let category: StepType = 'Action';
      let conditionExpr = '';

      if (/WorkflowCore\.Primitives\.If\b/i.test(rawStepType) || rawStepType.toLowerCase() === 'if') {
        category = 'If';
      } else if (/WorkflowCore\.Primitives\.While\b/i.test(rawStepType) || rawStepType.toLowerCase() === 'while') {
        category = 'While';
      } else {
        category = 'Action';
      }

      // Extract condition if present in Inputs
      if (step.Inputs && typeof step.Inputs === 'object') {
        const cond = (step.Inputs as any).Condition;
        if (typeof cond === 'string') {
          conditionExpr = cond.startsWith('data.') ? cond.slice(5) : cond;
        }
      }

      // Normalize inputs and outputs safely
      const inputs: Record<string, string> = {};
      if (step.Inputs && typeof step.Inputs === 'object') {
        for (const [k, v] of Object.entries(step.Inputs)) {
          if (category === 'If' || category === 'While') {
            if (k === 'Condition') continue; // condition handled separately
          }
          inputs[k] = typeof v === 'object' ? JSON.stringify(v) : String(v ?? '');
        }
      }

      const outputs: Record<string, string> = {};
      if (step.Outputs && typeof step.Outputs === 'object') {
        for (const [k, v] of Object.entries(step.Outputs)) {
          outputs[k] = String(v ?? '');
        }
      }

      const nodeData: WorkflowNodeData = {
        label: step.Name || step.Id,
        nodeCategory: category,
        stepType: rawStepType,
        cancelCondition: step.CancelCondition || '',
        conditionExpression: conditionExpr,
        inputs: Object.keys(inputs).length > 0 ? inputs : undefined,
        outputs: Object.keys(outputs).length > 0 ? outputs : undefined,
        errorBehavior: step.ErrorBehavior,
        retryInterval: step.RetryInterval,
        saga: step.Saga,
        proceedOnCancel: step.ProceedOnCancel,
      };

      const node: WorkflowNode = {
        id: stepId,
        type: 'custom',
        position: { x: 0, y: 0 },
        data: nodeData,
      };
      nodesMap.set(stepId, node);
    }

    // Traverse Do branches
    if (Array.isArray(step.Do)) {
      for (const branch of step.Do) {
        if (Array.isArray(branch)) {
          let prevChildId: string | null = null;
          for (const child of branch) {
            collectSteps(child);
            if (prevChildId && child.Id) {
              rawEdges.push({
                source: prevChildId,
                target: String(child.Id),
                style: { stroke: '#3b82f6' },
              });
            }
            prevChildId = child.Id ? String(child.Id) : null;
          }

          // If current step is an If or While, link handle to first step or jump target
          if (branch.length > 0 && branch[0]?.Id) {
            const firstChild = branch[0];
            const isJump = firstChild.Id.endsWith('_TrueJump') || firstChild.Id.endsWith('_BodyJump');
            const targetId = isJump && firstChild.NextStepId ? String(firstChild.NextStepId) : String(firstChild.Id);

            if (step.StepType && /Primitives\.If\b/i.test(step.StepType)) {
              rawEdges.push({
                source: stepId,
                target: targetId,
                sourceHandle: 'true',
                label: 'TRUE',
                style: { stroke: '#10b981' },
              });
            } else if (step.StepType && /Primitives\.While\b/i.test(step.StepType)) {
              rawEdges.push({
                source: stepId,
                target: targetId,
                sourceHandle: 'body',
                label: 'BODY',
                style: { stroke: '#10b981' },
              });
            }
          }
        }
      }
    }

    // Traverse NextStepId
    if (step.NextStepId) {
      const isIf = step.StepType && /Primitives\.If\b/i.test(step.StepType);
      const isWhile = step.StepType && /Primitives\.While\b/i.test(step.StepType);

      rawEdges.push({
        source: stepId,
        target: String(step.NextStepId),
        sourceHandle: isIf ? 'false' : isWhile ? 'next' : undefined,
        label: isIf ? 'FALSE' : isWhile ? 'NEXT' : undefined,
        style: { stroke: isIf ? '#ef4444' : '#3b82f6' },
      });
    }

    // Traverse SelectNextStep
    if (step.SelectNextStep && typeof step.SelectNextStep === 'object') {
      for (const [targetId, expr] of Object.entries(step.SelectNextStep)) {
        rawEdges.push({
          source: stepId,
          target: String(targetId),
          label: String(expr),
          style: { stroke: '#8b5cf6' },
        });
      }
    }

    // Traverse CompensateWith
    if (Array.isArray(step.CompensateWith)) {
      for (const compChild of step.CompensateWith) {
        collectSteps(compChild);
      }
    }
  }

  // Collect all steps from root
  for (const step of stepsList) {
    collectSteps(step);
  }

  // Build clean edges with unique IDs and remove internal pseudo jump nodes if created
  const cleanEdges: Edge[] = [];
  const edgeSet = new Set<string>();

  rawEdges.forEach((re, index) => {
    const edgeKey = `${re.source}->${re.target}-${re.sourceHandle || ''}`;
    if (!edgeSet.has(edgeKey)) {
      edgeSet.add(edgeKey);
      cleanEdges.push({
        id: `e_${re.source}_${re.target}_${index}`,
        source: re.source,
        target: re.target,
        sourceHandle: re.sourceHandle,
        animated: true,
        label: re.label,
        style: re.style || { stroke: '#3b82f6' },
      });
    }
  });

  // Filter out any synthetic Jump nodes from the visual canvas if they don't have custom logic
  const nodes = Array.from(nodesMap.values()).filter(
    (n) => !n.id.endsWith('_TrueJump') && !n.id.endsWith('_BodyJump')
  );

  // Auto-layout nodes using DAG hierarchical positioning
  layoutNodesDAG(nodes, cleanEdges);

  return {
    metadata,
    nodes,
    edges: cleanEdges,
  };
}

/**
 * Calculates hierarchical DAG layout for nodes.
 */
export function layoutNodesDAG(nodes: WorkflowNode[], edges: Edge[]) {
  if (nodes.length === 0) return;

  const nodeMap = new Map<string, WorkflowNode>();
  nodes.forEach((n) => nodeMap.set(n.id, n));

  const inDegree = new Map<string, number>();
  const adj = new Map<string, string[]>();

  nodes.forEach((n) => {
    inDegree.set(n.id, 0);
    adj.set(n.id, []);
  });

  edges.forEach((e) => {
    if (adj.has(e.source) && nodeMap.has(e.target)) {
      adj.get(e.source)!.push(e.target);
      inDegree.set(e.target, (inDegree.get(e.target) || 0) + 1);
    }
  });

  // Find roots (in-degree 0)
  const roots = nodes.filter((n) => (inDegree.get(n.id) || 0) === 0);
  if (roots.length === 0 && nodes.length > 0) {
    roots.push(nodes[0]);
  }

  const levels = new Map<string, number>();
  const queue: { id: string; level: number }[] = roots.map((r) => ({ id: r.id, level: 0 }));
  const visited = new Set<string>();

  roots.forEach((r) => levels.set(r.id, 0));

  while (queue.length > 0) {
    const { id, level } = queue.shift()!;
    visited.add(id);

    const neighbors = adj.get(id) || [];
    for (const nxt of neighbors) {
      const nextLevel = Math.max(levels.get(nxt) ?? 0, level + 1);
      levels.set(nxt, nextLevel);
      if (!visited.has(nxt)) {
        queue.push({ id: nxt, level: nextLevel });
      }
    }
  }

  // Handle any disconnected components
  nodes.forEach((n) => {
    if (!levels.has(n.id)) {
      levels.set(n.id, 0);
    }
  });

  // Group nodes by level (column)
  const levelGroups = new Map<number, WorkflowNode[]>();
  nodes.forEach((n) => {
    const lvl = levels.get(n.id) || 0;
    if (!levelGroups.has(lvl)) levelGroups.set(lvl, []);
    levelGroups.get(lvl)!.push(n);
  });

  const COL_WIDTH = 280;
  const ROW_HEIGHT = 150;
  const START_X = 80;
  const START_Y = 100;

  // Position nodes
  levelGroups.forEach((group, lvl) => {
    group.forEach((node, rowIdx) => {
      node.position = {
        x: START_X + lvl * COL_WIDTH,
        y: START_Y + rowIdx * ROW_HEIGHT,
      };
    });
  });
}

/**
 * Serializes canvas state to WorkflowCore DSL (JSON or YAML).
 */
export function exportWorkflowDSL(
  metadata: WorkflowMetadata,
  nodes: WorkflowNode[],
  edges: Edge[],
  format: 'json' | 'yaml' = 'json'
): string {
  const steps: WorkflowCoreStepSource[] = nodes.map((node) => {
    const outEdges = edges.filter((e) => e.source === node.id);
    const cat = node.data.nodeCategory || 'Action';

    const step: WorkflowCoreStepSource = {
      Id: node.id,
      StepType: node.data.stepType || (cat === 'If' ? 'WorkflowCore.Primitives.If, WorkflowCore' : cat === 'While' ? 'WorkflowCore.Primitives.While, WorkflowCore' : 'MyApp.MyStep, MyApp'),
      Name: node.data.label || node.id,
    };

    if (node.data.cancelCondition) {
      step.CancelCondition = node.data.cancelCondition;
    }
    if (node.data.errorBehavior) {
      step.ErrorBehavior = node.data.errorBehavior;
    }
    if (node.data.retryInterval) {
      step.RetryInterval = node.data.retryInterval;
    }
    if (node.data.saga !== undefined) {
      step.Saga = Boolean(node.data.saga);
    }
    if (node.data.proceedOnCancel !== undefined) {
      step.ProceedOnCancel = Boolean(node.data.proceedOnCancel);
    }

    if (cat === 'If') {
      step.StepType = 'WorkflowCore.Primitives.If, WorkflowCore';
      const condExpr = node.data.conditionExpression || 'true';
      step.Inputs = {
        Condition: condExpr.startsWith('data.') ? condExpr : `data.${condExpr}`,
      };

      // True branch
      const trueEdge = outEdges.find((e) => e.sourceHandle === 'true');
      if (trueEdge) {
        step.Do = [
          [
            {
              Id: `${node.id}_TrueJump`,
              StepType: 'WorkflowCore.Primitives.Sequence, WorkflowCore',
              NextStepId: trueEdge.target,
            },
          ],
        ];
      }

      // False / Next branch
      const falseEdge = outEdges.find((e) => e.sourceHandle === 'false');
      if (falseEdge) {
        step.NextStepId = falseEdge.target;
      }
    } else if (cat === 'While') {
      step.StepType = 'WorkflowCore.Primitives.While, WorkflowCore';
      const condExpr = node.data.conditionExpression || 'true';
      step.Inputs = {
        Condition: condExpr.startsWith('data.') ? condExpr : `data.${condExpr}`,
      };

      // Body branch
      const bodyEdge = outEdges.find((e) => e.sourceHandle === 'body');
      if (bodyEdge) {
        step.Do = [
          [
            {
              Id: `${node.id}_BodyJump`,
              StepType: 'WorkflowCore.Primitives.Sequence, WorkflowCore',
              NextStepId: bodyEdge.target,
            },
          ],
        ];
      }

      // Next branch
      const nextEdge = outEdges.find((e) => e.sourceHandle === 'next');
      if (nextEdge) {
        step.NextStepId = nextEdge.target;
      }
    } else {
      // Action / Generic Step
      const nextEdge = outEdges[0];
      if (nextEdge) {
        step.NextStepId = nextEdge.target;
      }
    }

    // Merge custom inputs
    if (node.data.inputs && Object.keys(node.data.inputs).length > 0) {
      step.Inputs = { ...(step.Inputs || {}), ...node.data.inputs };
    }
    // Merge custom outputs
    if (node.data.outputs && Object.keys(node.data.outputs).length > 0) {
      step.Outputs = node.data.outputs;
    }

    return step;
  });

  const dslObject: WorkflowCoreDefinitionSource = {
    Id: metadata.id || 'GeneratedWorkflow',
    Version: metadata.version || 1,
  };

  if (metadata.description) {
    dslObject.Description = metadata.description;
  }
  if (metadata.dataType) {
    dslObject.DataType = metadata.dataType;
  }
  if (metadata.defaultErrorBehavior) {
    dslObject.DefaultErrorBehavior = metadata.defaultErrorBehavior;
  }
  if (metadata.defaultErrorRetryInterval) {
    dslObject.DefaultErrorRetryInterval = metadata.defaultErrorRetryInterval;
  }

  dslObject.Steps = steps;

  if (format === 'yaml') {
    return YAML.stringify(dslObject, { indent: 2 });
  }

  return JSON.stringify(dslObject, null, 2);
}
