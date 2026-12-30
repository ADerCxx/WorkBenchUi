# Dify 风格关系图组件与示例页 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 抽出可复用的 `FlowGraph` 关系图组件，视觉对齐浅灰点阵画布、白色圆角节点、色块图标与曲线连线；新增 `/graph-demo` 示例页验收样式。工作台现有关系图不改。

**Architecture:** `FlowGraph` 只消费通用节点/边；`toFlowElements` 负责去重、丢弃坏边、补默认图标色并做 dagre 左右布局。`GraphDemo` 提供模拟数据。路由挂在独立 `BlankLayout` 区域，主站菜单加入口。

**Tech Stack:** React 19、`@xyflow/react`、`dagre`、Less CSS Modules、Vitest、react-router-dom v7

**Spec:** `docs/superpowers/specs/2026-12-25-dify-flow-graph-design.md`

**Note:** 按用户规则，实现过程中不自动 git commit。下文若出现 Commit 步骤一律跳过，除非用户明确要求提交。PowerShell 用 `;` 分隔命令。

---

## File Structure

| 路径 | 职责 |
|------|------|
| `src/components/FlowGraph/types.ts` | 对外节点/边/Props |
| `src/components/FlowGraph/toFlowElements.ts` | 规范化 + 默认色/图标 + dagre |
| `src/components/FlowGraph/__tests__/toFlowElements.test.ts` | 纯函数单测 |
| `src/components/FlowGraph/index.tsx` | 画布、自定义节点、高亮 |
| `src/components/FlowGraph/index.less` | 点阵画布与节点样式 |
| `src/pages/GraphDemo/mockGraph.ts` | 模拟节点与边 |
| `src/pages/GraphDemo/index.tsx` | 示例页壳 |
| `src/pages/GraphDemo/index.less` | 全屏布局与返回入口 |
| `src/router/paths.ts` | 增加 `graphDemo` |
| `src/router/routes.tsx` | 挂载示例区域 |
| `src/router/menu.ts` | 主站菜单 |
| `.cursor/skills/routing-react-router/reference.md` | 补现有路由区域 |
| `.cursor/skills/vitest-pure-fn/reference.md` | 补单测索引 |
| `docs/superpowers/specs/2026-12-25-dify-flow-graph-design.md` | 收尾改状态为已实现 |

不改：`src/pages/Workbench/components/AnalysisPanel/**`

---

### Task 1: FlowGraph 类型与 toFlowElements + 单测

**Files:**
- Create: `src/components/FlowGraph/types.ts`
- Create: `src/components/FlowGraph/toFlowElements.ts`
- Create: `src/components/FlowGraph/__tests__/toFlowElements.test.ts`
- Modify: `.cursor/skills/vitest-pure-fn/reference.md`

- [ ] **Step 1: 写失败单测**

创建 `src/components/FlowGraph/__tests__/toFlowElements.test.ts`：

```ts
import { describe, expect, it } from 'vitest';
import {
  DEFAULT_NODE_COLORS,
  toFlowElements,
} from '../toFlowElements';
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
```

- [ ] **Step 2: 运行单测，确认失败**

```powershell
yarn vitest run src/components/FlowGraph/__tests__/toFlowElements.test.ts
```

Expected: FAIL，无法解析 `../toFlowElements` 或 `../types`。

- [ ] **Step 3: 写 types.ts**

创建 `src/components/FlowGraph/types.ts`：

```ts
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
```

- [ ] **Step 4: 写 toFlowElements.ts**

创建 `src/components/FlowGraph/toFlowElements.ts`：

```ts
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
    const height = node.summary
      ? NODE_HEIGHT_WITH_SUMMARY
      : NODE_HEIGHT_BASE;
    graph.setNode(node.id, { width: NODE_WIDTH, height });
  }
  for (const edge of edges) {
    graph.setEdge(edge.source, edge.target);
  }
  dagre.layout(graph);

  const flowNodes: Node<FlowNodeData, 'flow'>[] = nodes.map((node, index) => {
    const height = node.summary
      ? NODE_HEIGHT_WITH_SUMMARY
      : NODE_HEIGHT_BASE;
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
```

- [ ] **Step 5: 运行单测，确认通过**

```powershell
yarn vitest run src/components/FlowGraph/__tests__/toFlowElements.test.ts
```

Expected: PASS，7 个用例全部通过。

- [ ] **Step 6: 更新单测索引**

在 `.cursor/skills/vitest-pure-fn/reference.md` 的「项目单测索引」表末追加：

```markdown
| `src/components/FlowGraph/toFlowElements.ts` | `.../__tests__/toFlowElements.test.ts` |
```

---

### Task 2: FlowGraph 画布组件与样式

**Files:**
- Create: `src/components/FlowGraph/index.tsx`
- Create: `src/components/FlowGraph/index.less`

- [ ] **Step 1: 写组件入口**

创建 `src/components/FlowGraph/index.tsx`：

```tsx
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
    data.active ? styles.nodeActive : '',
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
  const mapped = useMemo(
    () => toFlowElements(nodes, edges),
    [nodes, edges],
  );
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
          style: highlighted
            ? { stroke: 'var(--accent)', strokeWidth: 2 }
            : { stroke: '#c5d0dc', strokeWidth: 1.5 },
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

  if (nodes.length === 0) {
    return <div className={styles.empty}>暂无关系数据</div>;
  }

  return (
    <div className={styles.root}>
      {title ? <h3 className={styles.title}>{title}</h3> : null}
      <div className={styles.canvas}>
        <ReactFlow
          nodes={flowNodes}
          edges={flowEdges}
          nodeTypes={nodeTypes}
          onNodeClick={handleNodeClick}
          onPaneClick={handlePaneClick}
          fitView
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
```

说明：图标色来自运行时 `data.color`，属于允许的动态单值内联。

- [ ] **Step 2: 写组件样式**

创建 `src/components/FlowGraph/index.less`：

```less
.root {
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  min-height: 0;
}

.title {
  flex-shrink: 0;
  margin: 0 0 12px;
  font-family: var(--heading);
  font-weight: 700;
  font-size: 14px;
  color: var(--text-h);
}

.canvas {
  flex: 1;
  min-height: 0;
  overflow: hidden;
  border-radius: 16px;
  background: #f2f4f7;
}

.empty {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  color: var(--text);
  background: #f2f4f7;
  border-radius: 16px;
}

.node {
  display: flex;
  align-items: center;
  gap: 10px;
  box-sizing: border-box;
  width: 100%;
  min-height: 56px;
  padding: 10px 14px;
  border: 1px solid #e6ebf2;
  border-radius: 16px;
  background: #fff;
  box-shadow: 0 8px 20px rgba(15, 23, 42, 0.06);
  color: var(--text-h);

  :global(.react-flow__handle) {
    width: 8px;
    height: 8px;
    border: 2px solid #fff;
    background: #84caff;
  }
}

.nodeActive {
  border-color: var(--accent);
  box-shadow:
    0 0 0 1px var(--accent),
    0 10px 24px rgba(15, 23, 42, 0.08);
}

.nodeDimmed {
  opacity: 0.38;
}

.icon {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border-radius: 8px;
  color: #fff;
  font-family: var(--heading);
  font-size: 12px;
  font-weight: 700;
  line-height: 1;
}

.body {
  min-width: 0;
  flex: 1;
}

.label {
  overflow: hidden;
  font-family: var(--heading);
  font-size: 13px;
  font-weight: 700;
  line-height: 1.3;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.summary {
  overflow: hidden;
  margin-top: 2px;
  color: var(--text);
  font-size: 12px;
  line-height: 1.3;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.canvas :global(.react-flow__controls) {
  overflow: hidden;
  border: 1px solid #e6ebf2;
  border-radius: 10px;
  box-shadow: 0 6px 16px rgba(15, 23, 42, 0.06);
}
```

- [ ] **Step 3: 确认组件可被 TypeScript 解析**

此时页面尚未挂载，先进入 Task 3。本步不单独跑浏览器。

---

### Task 3: GraphDemo 示例页

**Files:**
- Create: `src/pages/GraphDemo/mockGraph.ts`
- Create: `src/pages/GraphDemo/index.tsx`
- Create: `src/pages/GraphDemo/index.less`

- [ ] **Step 1: 写模拟数据**

创建 `src/pages/GraphDemo/mockGraph.ts`：

```ts
import type { FlowGraphEdge, FlowGraphNode } from '@/components/FlowGraph/types';

/** 示例页标题 */
export const MOCK_GRAPH_TITLE = '文档关系示例';

/** 模拟文档关系节点，含分支 */
export const MOCK_GRAPH_NODES: FlowGraphNode[] = [
  {
    id: 'root',
    label: '需求分析.md',
    summary: '本次迭代范围与约束',
    icon: '需',
  },
  {
    id: 'api',
    label: '接口说明.md',
    summary: '会话与分析接口',
    icon: '接',
  },
  {
    id: 'ui',
    label: '工作台交互.md',
    summary: '预览与分析面板',
    icon: '交',
  },
  {
    id: 'scan',
    label: '扫描规则.md',
    summary: '白名单与目录树',
    icon: '扫',
  },
  {
    id: 'graph',
    label: '关系图谱.md',
    summary: '右栏图数据契约',
    icon: '图',
  },
  {
    id: 'plain',
    label: '附录笔记.md',
    icon: '附',
  },
];

/** 模拟有向边 */
export const MOCK_GRAPH_EDGES: FlowGraphEdge[] = [
  { id: 'e1', source: 'root', target: 'api', label: '约束' },
  { id: 'e2', source: 'root', target: 'ui', label: '约束' },
  { id: 'e3', source: 'api', target: 'graph', label: '产出' },
  { id: 'e4', source: 'ui', target: 'scan', label: '依赖' },
  { id: 'e5', source: 'ui', target: 'graph', label: '展示' },
  { id: 'e6', source: 'scan', target: 'plain' },
];
```

- [ ] **Step 2: 写示例页**

创建 `src/pages/GraphDemo/index.tsx`：

```tsx
import FlowGraph from '@/components/FlowGraph';
import { PATHS } from '@/router/paths';
import { Link } from 'react-router-dom';
import styles from './index.less';
import {
  MOCK_GRAPH_EDGES,
  MOCK_GRAPH_NODES,
  MOCK_GRAPH_TITLE,
} from './mockGraph';

/**
 * 关系图样式示例页：只用于验收 FlowGraph，不接分析业务。
 */
function GraphDemo() {
  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div>
          <p className={styles.kicker}>样式示例</p>
          <h1 className={styles.heading}>关系图组件</h1>
        </div>
        <Link to={PATHS.home} className={styles.back}>
          返回首页
        </Link>
      </header>
      <div className={styles.stage}>
        <FlowGraph
          title={MOCK_GRAPH_TITLE}
          nodes={MOCK_GRAPH_NODES}
          edges={MOCK_GRAPH_EDGES}
        />
      </div>
    </div>
  );
}

export default GraphDemo;
```

- [ ] **Step 3: 写示例页样式**

创建 `src/pages/GraphDemo/index.less`：

```less
.page {
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  width: 100%;
  height: 100%;
  min-height: 0;
  padding: 20px 24px 24px;
  background: #f8fafc;
}

.header {
  display: flex;
  flex-shrink: 0;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 16px;
}

.kicker {
  margin: 0 0 4px;
  color: var(--text);
  font-size: 12px;
}

.heading {
  margin: 0;
  font-family: var(--heading);
  font-size: 22px;
  font-weight: 700;
  color: var(--text-h);
}

.back {
  color: var(--text-h);
  font-size: 14px;
  text-decoration: none;
}

.stage {
  flex: 1;
  min-height: 0;
}
```

---

### Task 4: 路由与菜单

**Files:**
- Modify: `src/router/paths.ts`
- Modify: `src/router/routes.tsx`
- Modify: `src/router/menu.ts`
- Modify: `.cursor/skills/routing-react-router/reference.md`

- [ ] **Step 1: 增加路径常量**

在 `src/router/paths.ts` 的 `PATHS` 中、`blank` 之后增加：

```ts
  /** 关系图样式示例 */
  graphDemo: '/graph-demo',
```

- [ ] **Step 2: 挂载路由区域**

在 `src/router/routes.tsx`：

1. 增加懒加载：

```ts
const GraphDemo = lazy(() => import('@/pages/GraphDemo'));
```

2. 在 `/blank` 区域之后、根级 `*` 之前增加：

```tsx
      {
        path: PATHS.graphDemo,
        element: <BlankLayout />,
        errorElement: <RouteError />,
        handle: { title: '关系图示例' } satisfies RouteMeta,
        children: [
          {
            index: true,
            element: <GraphDemo />,
            handle: { title: '关系图示例' } satisfies RouteMeta,
          },
          {
            path: '*',
            element: <NotFound />,
            handle: { title: '页面不存在' } satisfies RouteMeta,
          },
        ],
      },
```

- [ ] **Step 3: 增加主站菜单**

将 `src/router/menu.ts` 的 `mainMenu` 改为：

```ts
export const mainMenu: MenuItem[] = [
  { to: PATHS.home, label: '首页' },
  { to: PATHS.workbench, label: '工作台' },
  { to: PATHS.regexSettings, label: '正则设置' },
  { to: PATHS.graphDemo, label: '关系图示例' },
];
```

- [ ] **Step 4: 更新路由 reference**

在 `.cursor/skills/routing-react-router/reference.md` 的「现有路由区域」表中追加：

```markdown
| `/graph-demo` | `BlankLayout` | GraphDemo（index） | 关系图样式示例 |
```

---

### Task 5: 验证与文档收尾

**Files:**
- Modify: `docs/superpowers/specs/2026-12-25-dify-flow-graph-design.md`
- Test: `src/components/FlowGraph/__tests__/toFlowElements.test.ts`

- [ ] **Step 1: 跑 lint / test / build**

```powershell
yarn lint
yarn test
yarn build
```

Expected: 三条命令退出码均为 0。

- [ ] **Step 2: 浏览器验收**

开发服务若未启动：

```powershell
yarn dev
```

打开 `https://localhost:5173/graph-demo`（以终端实际地址为准），确认：

1. 点阵画布、圆角节点、色块图标、曲线连线可见，图中有分支
2. 可缩放、平移；初始节点完整可见
3. 点击节点后邻居与相邻边高亮，点击空白后恢复
4. 有摘要节点显示副文案；`附录笔记.md` 无摘要、不留空行
5. 首页顶部导航可进入本页；`/workbench` 分析右栏外观与改前一致
6. 访问 `/graph-demo/missing` 显示本区域 404

- [ ] **Step 3: 回写 spec 状态**

将 `docs/superpowers/specs/2026-12-25-dify-flow-graph-design.md` 的状态改为 `已实现`，修订记录追加：

```markdown
| 2026-12-25 | 实现落地：FlowGraph 组件 + `/graph-demo` 示例页 |
```

---

## Spec Coverage

| Spec 要求 | Task |
|-----------|------|
| 共享 FlowGraph 组件 | Task 1–2 |
| 默认色板 / 首字图标 / 可选 color、icon | Task 1 |
| 去重、坏边、空数据文案 | Task 1–2 |
| 点阵画布、圆角节点、曲线、高亮 | Task 2 |
| `/graph-demo` 模拟数据与分支 | Task 3 |
| 路由、菜单、区域 404 | Task 4 |
| 不改工作台 RelationGraph | 全任务均不触碰该目录 |
| 单测与浏览器验收 | Task 1、Task 5 |
