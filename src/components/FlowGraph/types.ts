/** 关系图节点：调用方只传语义字段，不含坐标 */
export type FlowGraphNode = {
  id: string;
  label: string;
  summary?: string;
  icon?: string;
  color?: string;
};

/** 关系图边 */
export type FlowGraphEdge = {
  id: string;
  source: string;
  target: string;
  label?: string;
};

/** FlowGraph 对外 Props */
export type FlowGraphProps = {
  nodes: FlowGraphNode[];
  edges: FlowGraphEdge[];
  title?: string;
  onNodeClick?: (id: string) => void;
};
