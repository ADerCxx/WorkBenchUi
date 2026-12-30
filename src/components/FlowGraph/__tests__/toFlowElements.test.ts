import { describe, expect, it } from 'vitest';
import { DEFAULT_NODE_COLORS, toFlowElements } from '../toFlowElements';
import type { FlowGraphEdge, FlowGraphNode } from '../types';

const nodes: FlowGraphNode[] = [
  { id: 'a', label: 'Alpha', summary: '说明 A' },
  { id: 'b', label: 'Beta', icon: 'B', color: '#111111' },
  { id: 'a', label: 'Duplicate' },
];

const edges: FlowGraphEdge[] = [
  { id: 'e1', source: 'a', target: 'b', label: '引用' },
  { id: 'e-bad', source: 'a', target: 'missing' },
];

describe('toFlowElements', () => {
  it('重复节点 id 应保留先出现的节点', () => {
    const { nodes: flowNodes } = toFlowElements(nodes, edges);
    expect(flowNodes.map((n) => n.id)).toEqual(['a', 'b']);
    expect(flowNodes[0]?.data.label).toBe('Alpha');
  });

  it('应丢弃指向不存在节点的边', () => {
    const { edges: flowEdges } = toFlowElements(nodes, edges);
    expect(flowEdges).toHaveLength(1);
    expect(flowEdges[0]).toMatchObject({
      id: 'e1',
      source: 'a',
      target: 'b',
      label: '引用',
    });
  });

  it('未传 color 时应按默认色板循环补齐', () => {
    const { nodes: flowNodes } = toFlowElements(nodes, edges);
    expect(flowNodes[0]?.data.color).toBe(DEFAULT_NODE_COLORS[0]);
    expect(flowNodes[1]?.data.color).toBe('#111111');
  });

  it('未传 icon 时应使用标题首字', () => {
    const { nodes: flowNodes } = toFlowElements(nodes, edges);
    expect(flowNodes[0]?.data.icon).toBe('A');
    expect(flowNodes[1]?.data.icon).toBe('B');
  });

  it('有 summary 的节点 data 应带上 summary', () => {
    const { nodes: flowNodes } = toFlowElements(nodes, edges);
    expect(flowNodes[0]?.data.summary).toBe('说明 A');
    expect(flowNodes[1]?.data.summary).toBeUndefined();
  });

  it('节点应为 flow 类型且坐标为有限数值', () => {
    const { nodes: flowNodes } = toFlowElements(nodes, edges);
    for (const node of flowNodes) {
      expect(node.type).toBe('flow');
      expect(Number.isFinite(node.position.x)).toBe(true);
      expect(Number.isFinite(node.position.y)).toBe(true);
    }
  });

  it('相同输入应产生相同布局坐标', () => {
    const first = toFlowElements(nodes, edges);
    const second = toFlowElements(nodes, edges);
    expect(first.nodes.map((n) => n.position)).toEqual(
      second.nodes.map((n) => n.position),
    );
  });
});
