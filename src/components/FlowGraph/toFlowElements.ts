import type { Edge, Node } from '@xyflow/react';
import dagre from 'dagre';
import type { FlowGraphEdge, FlowGraphNode } from './types';

/** 自定义节点渲染数据 */
export type FlowNodeData = {
  label: string;
  summary?: string;
  icon: string;
  color: string;
  active?: boolean;
  current?: boolean;
  dimmed?: boolean;
};

/** 未传 color 时按序循环使用的默认色板 */
export const DEFAULT_NODE_COLORS = [
  '#F79009',
  '#12B76A',
  '#2E90FA',
  '#6172F3',
  '#7A5AF8',
  '#EE46BC',
] as const;

export const NODE_WIDTH = 240;
export const NODE_HEIGHT_BASE = 56;
export const NODE_HEIGHT_WITH_SUMMARY = 76;

/**
 * 保留先出现的节点，丢弃后续同 id；再丢掉指向不存在节点的边。
 */
export function normalizeGraph(
  nodes: FlowGraphNode[],
  edges: FlowGraphEdge[],
): { nodes: FlowGraphNode[]; edges: FlowGraphEdge[] } {
  const seen = new Set<string>();
  const uniqueNodes: FlowGraphNode[] = [];
  for (const node of nodes) {
    if (seen.has(node.id)) continue;
    seen.add(node.id);
    uniqueNodes.push(node);
  }
  const ids = new Set(uniqueNodes.map((node) => node.id));
  const validEdges = edges.filter(
    (edge) => ids.has(edge.source) && ids.has(edge.target),
  );
  return { nodes: uniqueNodes, edges: validEdges };
}

/** 取标题首字作为默认图标文字 */
function firstChar(label: string): string {
  const text = label.trim();
  return text ? (Array.from(text)[0] ?? '?') : '?';
}

/**
 * 语义节点/边 → 带 dagre 坐标的 xyflow 元素。
 */
export function toFlowElements(
  nodesInput: FlowGraphNode[],
  edgesInput: FlowGraphEdge[],
): {
  nodes: Node<FlowNodeData, 'flow'>[];
  edges: Edge[];
} {
  const { nodes, edges } = normalizeGraph(nodesInput, edgesInput);
  const graph = new dagre.graphlib.Graph();
  graph.setDefaultEdgeLabel(() => ({}));
  graph.setGraph({ rankdir: 'LR', nodesep: 48, ranksep: 88 });

  for (const node of nodes) {
    const height = node.summary ? NODE_HEIGHT_WITH_SUMMARY : NODE_HEIGHT_BASE;
    graph.setNode(node.id, { width: NODE_WIDTH, height });
  }
  for (const edge of edges) {
    graph.setEdge(edge.source, edge.target);
  }
  dagre.layout(graph);

  const flowNodes: Node<FlowNodeData, 'flow'>[] = nodes.map((node, index) => {
    const height = node.summary ? NODE_HEIGHT_WITH_SUMMARY : NODE_HEIGHT_BASE;
    const pos = graph.node(node.id);
    const data: FlowNodeData = {
      label: node.label,
      icon: node.icon?.trim() || firstChar(node.label),
      color:
        node.color?.trim() ||
        DEFAULT_NODE_COLORS[index % DEFAULT_NODE_COLORS.length],
    };
    if (node.summary) data.summary = node.summary;
    return {
      id: node.id,
      type: 'flow' as const,
      position: {
        x: (pos?.x ?? 0) - NODE_WIDTH / 2,
        y: (pos?.y ?? 0) - height / 2,
      },
      data,
      style: { width: NODE_WIDTH },
    };
  });

  const flowEdges: Edge[] = edges.map((edge) => ({
    id: edge.id,
    source: edge.source,
    target: edge.target,
    label: edge.label,
    type: 'default',
  }));

  return { nodes: flowNodes, edges: flowEdges };
}
