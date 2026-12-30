# Dify 风格关系图组件与示例页

日期：2026-12-25  
状态：已实现  

承接：

- `docs/superpowers/specs/2026-08-07-analysis-panel-relation-graph-design.md`（工作台右栏现有关系图；本切片不改其代码）
- `docs/superpowers/specs/2026-07-30-routing-scaffold-design.md`（路由区域与布局）

## 目标

抽出可复用的关系图画布组件，视觉对齐工作流编辑器常见风格：浅灰点阵画布、白色圆角节点、左侧色块图标、标题与可选摘要、平滑曲线连线。新增独立示例路由，用模拟数据验收样式。组件数据契约保持「节点 + 边」，不绑定文档分析业务，便于后续接到其它展示场景。

### 成功标准

1. 访问 `/graph-demo` 可看到全屏示例画布，节点、连线、点阵背景达到可对照验收的完成度
2. 主站顶部导航出现「关系图示例」入口，点击进入该页
3. 画布支持缩放、平移；点击节点高亮该节点及其相邻边与邻居
4. 组件只消费通用节点/边数据，不依赖工作台 `GraphJson`、分析面板或文件选中逻辑
5. `/workbench` 现有分析结果与 `RelationGraph` 行为保持不变

## 非目标

- 改造工作台分析右栏或替换现有 `RelationGraph`
- 按文件扩展名、业务类型制定图标配色规则
- 节点拖拽、手动连线、图结构编辑
- 对话学习转折点等后续业务场景的数据接入
- 暗色主题专项适配（跟随现有全局变量即可，不做单独视觉稿）
- 复杂图工具（多跳筛选、边类型工具栏、小地图定制）

## 决策

| 决策点 | 选择 | 说明 |
|--------|------|------|
| 落地方式 | 共享组件 + 示例路由 | 组件可复用；业务页本轮不切换 |
| 组件位置 | `src/components/FlowGraph/` | 跨页面复用，不放进 Workbench |
| 示例页 | `src/pages/GraphDemo/` | 只负责模拟数据与页面壳 |
| 路由 | `/graph-demo`，`BlankLayout` | 全屏画布，便于看样式 |
| 导航 | 写入 `mainMenu` | 方便直接打开验收 |
| 渲染库 | 已有 `@xyflow/react` + `dagre` | 不新增图库 |
| 布局 | `dagre` 左右分层 | 与现有关系图方向一致 |
| 节点内容 | 色块图标 + 标题 + 可选摘要 | 无摘要时只显示标题 |
| 图标颜色 | 节点可传 `color`；未传则按默认色板循环 | 本轮不做类型映射 |
| 图标内容 | 节点可传短文本 `icon`；未传则用标题首字 | 不引入新图标库 |
| 交互 | 缩放平移 + 点击高亮邻居 | 只读，不可拖节点、不可连线 |
| 工作台 | 不改 | 确认样式后再评估替换 |

## 技术方案

### 组件数据契约

调用方传入语义节点和边，不含坐标、不含 xyflow 内部字段。

```ts
export type FlowGraphNode = {
  id: string;
  label: string;
  summary?: string;
  icon?: string;
  color?: string;
};

export type FlowGraphEdge = {
  id: string;
  source: string;
  target: string;
  label?: string;
};

export type FlowGraphProps = {
  nodes: FlowGraphNode[];
  edges: FlowGraphEdge[];
  title?: string;
  onNodeClick?: (id: string) => void;
};
```

| 字段 | 约束 |
|------|------|
| `nodes[].id` / `label` | 必填 |
| `nodes[].summary` | 可选；有则显示为副文案 |
| `nodes[].icon` | 可选；建议 1～2 个字符 |
| `nodes[].color` | 可选；CSS 颜色，用于左侧色块 |
| `edges[].id` / `source` / `target` | 必填；`source`/`target` 为节点 id |
| `edges[].label` | 可选 |
| `title` | 可选；有则显示在画布上方 |
| `onNodeClick` | 可选 |

坏边处理：丢弃 `source` 或 `target` 指向不存在节点的边，其余照常渲染。`nodes` 为空时不渲染画布，显示「暂无关系数据」。

### 视觉

| 元素 | 要求 |
|------|------|
| 画布 | 浅灰底 + 点阵背景；占满父容器剩余高度 |
| 节点 | 白底、大圆角、轻阴影；左侧圆角色块图标，右侧标题，有摘要时标题下显示摘要 |
| 连接点 | 节点左右保留锚点；默认弱化，避免抢标题 |
| 连线 | 平滑曲线，浅灰蓝；高亮时改为强调色并略加粗；边标签使用浅色底，避免压在曲线上难以辨认 |
| 选中 | 当前节点描边强于邻居；非邻居降低透明度；相关连线同步加强 |
| 控件 | 保留基础缩放控件，隐藏 attribution |

字族遵循现有角色变量：标题 `--heading`，正文默认 `--sans`。颜色优先用全局 CSS 变量；点阵底、节点阴影等本组件专用色可写在组件 less 内。

### 目录

```
src/components/FlowGraph/
  index.tsx           # 画布、自定义节点、高亮
  index.less
  types.ts            # 对外节点/边/Props
  toFlowElements.ts   # 语义数据 → xyflow 元素 + dagre
src/pages/GraphDemo/
  index.tsx           # 示例页：模拟数据 + FlowGraph
  index.less
  mockGraph.ts        # 模拟节点与边
src/router/paths.ts   # 增加 graphDemo
src/router/routes.tsx # BlankLayout 区域挂载
src/router/menu.ts    # 主站菜单入口
```

`toFlowElements` 为纯函数：输入契约数据，输出带坐标的 nodes/edges。默认色板与首字图标在映射阶段补齐。

### 示例数据

`GraphDemo` 使用一份固定模拟图，语义接近文档关系：多个带标题和短摘要的节点、若干有向边、至少一处分支。不请求接口，不读工作台扫描结果。

### 路由

| 路径 | Layout | 页面 | 菜单 |
|------|--------|------|------|
| `/graph-demo` | `BlankLayout` | `GraphDemo` | 主站「关系图示例」 |

按现有路由约定：路径进 `PATHS`，页面 `lazy`，叶子路由补 `handle.title`，该区域保留 `*` 兜底与 `errorElement`。`/graph-demo/xxx` 落在本区域 404。

### 交互

| 能力 | 行为 |
|------|------|
| 布局 | 前端 `dagre`，`rankdir: 'LR'` |
| 画布 | 缩放、平移、`fitView` |
| 点击节点 | 高亮自身、邻居与相邻边；若传入 `onNodeClick` 则回调节点 id |
| 点击空白 | 清除高亮 |
| 编辑 | 节点不可拖、不可连 |

示例页可不传 `onNodeClick`，只验收高亮与样式。

### 错误与边界

| 情况 | 行为 |
|------|------|
| `nodes` 为空 | 「暂无关系数据」 |
| 存在坏边 | 丢弃坏边，渲染其余 |
| 重复节点 id | 保留先出现的节点，丢弃后续同 id 节点 |
| 超长标题/摘要 | 单行省略，避免撑破节点 |

## 测试要点

1. 打开 `/graph-demo`：点阵画布、圆角节点、色块图标、曲线连线可见；模拟图含分支
2. 缩放、平移可用；初始 `fitView` 后节点完整可见
3. 点击节点：邻居与相邻边高亮；点击空白后恢复
4. 有摘要的节点显示副文案，无摘要的节点不留空行
5. 顶部导航可进入示例页；`/workbench` 分析右栏外观与交互与改前一致
6. `toFlowElements`：合法数据产出坐标；坏边被丢弃；未传 `color` 时仍有稳定默认色

纯函数测试覆盖 `toFlowElements`（及若抽出的去重/坏边过滤）。组件 DOM 不测。

## 修订记录

| 日期 | 摘要 |
|------|------|
| 2026-12-25 | 初稿：共享 FlowGraph 组件 + `/graph-demo` 示例页；不改工作台现有关系图 |
| 2026-12-25 | 实现落地：FlowGraph 组件 + `/graph-demo` 示例页；边标签加浅色底 |
| 2026-12-25 | 高亮区分当前节点与邻居；示例页收紧页头，画布作为首屏主体 |
