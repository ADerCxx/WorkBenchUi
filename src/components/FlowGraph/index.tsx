import {
  Background,
  BackgroundVariant,
  Controls,
  Handle,
  Position,
  ReactFlow,
  type Node,
  type NodeMouseHandler,
  type NodeProps,
  type NodeTypes,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { useCallback, useMemo, useState } from 'react';
import styles from './index.less';
import { toFlowElements, type FlowNodeData } from './toFlowElements';
import type { FlowGraphProps } from './types';

export type { FlowGraphEdge, FlowGraphNode, FlowGraphProps } from './types';

type FlowCanvasNode = Node<FlowNodeData, 'flow'>;

/**
 * Dify 风格只读节点：色块图标 + 标题 + 可选摘要。
 */
function FlowNode({ data }: NodeProps<FlowCanvasNode>) {
  const className = [
    styles.node,
    data.current ? styles.nodeCurrent : '',
    data.active && !data.current ? styles.nodeActive : '',
    data.dimmed ? styles.nodeDimmed : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={className}>
      <Handle type="target" position={Position.Left} />
      <span
        className={styles.icon}
        style={{ background: data.color }}
        aria-hidden
      >
        {data.icon}
      </span>
      <div className={styles.body}>
        <div className={styles.label}>{data.label}</div>
        {data.summary ? (
          <div className={styles.summary}>{data.summary}</div>
        ) : null}
      </div>
      <Handle type="source" position={Position.Right} />
    </div>
  );
}

const nodeTypes: NodeTypes = {
  flow: FlowNode,
};

/**
 * 可复用关系图画布：点阵背景、圆角节点、曲线连线、点击高亮邻居。
 */
function FlowGraph({ nodes, edges, title, onNodeClick }: FlowGraphProps) {
  const mapped = useMemo(() => toFlowElements(nodes, edges), [nodes, edges]);
  const [activeId, setActiveId] = useState<string | null>(null);

  const neighborIds = useMemo(() => {
    if (!activeId) return new Set<string>();
    const ids = new Set<string>([activeId]);
    for (const edge of mapped.edges) {
      if (edge.source === activeId) ids.add(edge.target);
      if (edge.target === activeId) ids.add(edge.source);
    }
    return ids;
  }, [activeId, mapped.edges]);

  const flowNodes = useMemo(
    () =>
      mapped.nodes.map((node) => ({
        ...node,
        data: {
          ...node.data,
          active: neighborIds.has(node.id),
          current: node.id === activeId,
          dimmed: Boolean(activeId) && !neighborIds.has(node.id),
        },
      })),
    [activeId, mapped.nodes, neighborIds],
  );

  const flowEdges = useMemo(
    () =>
      mapped.edges.map((edge) => {
        const highlighted =
          Boolean(activeId) &&
          (edge.source === activeId || edge.target === activeId);
        return {
          ...edge,
          labelStyle: {
            fill: highlighted ? '#175cd3' : '#344054',
            fontSize: 12,
            fontWeight: 600,
          },
          labelBgStyle: { fill: '#ffffff', fillOpacity: 0.96 },
          labelBgPadding: [8, 4] as [number, number],
          labelBgBorderRadius: 6,
          style: highlighted
            ? { stroke: 'var(--accent)', strokeWidth: 2.4 }
            : {
                stroke: activeId ? '#d5dde8' : '#b7c3d4',
                strokeWidth: 1.8,
              },
        };
      }),
    [activeId, mapped.edges],
  );

  const handleNodeClick: NodeMouseHandler<FlowCanvasNode> = useCallback(
    (_event, node) => {
      setActiveId(node.id);
      onNodeClick?.(node.id);
    },
    [onNodeClick],
  );

  const handlePaneClick = useCallback(() => {
    setActiveId(null);
  }, []);

  /** 点击节点以外的画布区域时清除高亮 */
  const handleCanvasClick = useCallback(
    (event: { target: EventTarget | null }) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      if (target.closest('.react-flow__node')) return;
      if (target.closest('.react-flow__controls')) return;
      setActiveId(null);
    },
    [],
  );

  if (nodes.length === 0) {
    return <div className={styles.empty}>暂无关系数据</div>;
  }

  return (
    <div className={styles.root}>
      {title ? <h3 className={styles.title}>{title}</h3> : null}
      <div className={styles.canvas} onClick={handleCanvasClick}>
        <ReactFlow
          nodes={flowNodes}
          edges={flowEdges}
          nodeTypes={nodeTypes}
          onNodeClick={handleNodeClick}
          onPaneClick={handlePaneClick}
          fitView
          fitViewOptions={{ padding: 0.12 }}
          minZoom={0.45}
          maxZoom={1.6}
          nodesDraggable={false}
          nodesConnectable={false}
          elementsSelectable={false}
          proOptions={{ hideAttribution: true }}
        >
          <Background
            variant={BackgroundVariant.Dots}
            gap={18}
            size={1.2}
            color="#d0d7e2"
          />
          <Controls showInteractive={false} />
        </ReactFlow>
      </div>
    </div>
  );
}

export default FlowGraph;
