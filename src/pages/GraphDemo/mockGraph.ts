import type {
  FlowGraphEdge,
  FlowGraphNode,
} from '@/components/FlowGraph/types';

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
