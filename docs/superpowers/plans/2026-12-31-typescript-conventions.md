# TypeScript 写法规范 Skill Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 新增独立 skill `typescript-conventions` 与配套 Rule，并从目录/业务 skill 中去掉 TS 语法教学。

**Architecture:** `typescript-conventions` 只约定 TS 写法；`module-file-layout` 只约定路径与文件摆放。业务 skill 保留领域模板代码，不再复述语言细则。Rule 在编辑 `src/**/*.{ts,tsx}` 时指向新 skill。本切片不改 `src/**`。

**Tech Stack:** Cursor Skill / Rule（Markdown）、现有 `tsconfig` 的 `verbatimModuleSyntax` 与 `erasableSyntaxOnly`

**Spec:** `docs/superpowers/specs/2026-12-31-typescript-conventions-design.md`

**Commit 约定：** 本仓库禁用 skills 自动提交；各 Task 的 Commit 步骤仅在用户明确要求时执行。PowerShell 用 `;` 分隔命令。

---

## File Structure

| 路径 | 职责 |
|------|------|
| `.cursor/skills/typescript-conventions/SKILL.md` | TS 写法硬规则、触发条件、最小示例 |
| `.cursor/skills/typescript-conventions/reference.md` | 禁区清单、对照表、收窄手法、可改的 tsconfig 路径 |
| `.cursor/rules/typescript-conventions.mdc` | 编辑 TS/TSX 时的短约束 |
| `.cursor/skills/module-file-layout/SKILL.md` | 去掉语法教学，只留目录与落盘 |
| `.cursor/skills/api-request/SKILL.md` | 去掉 enum / erasableSyntaxOnly 语言禁令 |
| `.cursor/skills/form-antd/reference.md` | 枚举行改为落盘/命名，不讲语言课 |
| `.cursor/skills/routing-react-router/reference.md` | 去掉 TypeScript / satisfies 语言说明 |
| `.cursor/skills/state-management-zustand/reference.md` | 去掉 TypeScript 语言说明，保留 types.ts 落盘 |
| `.cursor/skills/state-management-zustand/SKILL.md` | 目录表类型行改为落盘表述，骨架示例保留 |
| `.cursor/skills/css-module-less/SKILL.md` | 文末指向新 skill |
| `.cursor/rules/css-module-less.mdc` | 文末指向新 skill |
| `.cursor/rules/form-antd.mdc` | 文末补 TS 写法指向 |
| `.cursor/rules/routing-react-router.mdc` | 文末补 TS 写法指向 |
| `.cursor/rules/state-management-zustand.mdc` | 文末补 TS 写法指向 |
| `.cursor/templates/README.md` | 不需要 kit 的 Skill 名单补名 |
| `docs/superpowers/specs/2026-12-31-typescript-conventions-design.md` | 收尾改状态为已实现 |

不改：`src/**`、历史业务 design / plan、`tsconfig*.json`、ESLint 配置。  
`routing-react-router/SKILL.md`、`form-antd/SKILL.md`、`api-request/reference.md` 的领域模板代码保持原样。`state-management-zustand/SKILL.md` 仅改目录表类型行，骨架示例保持原样。

---

### Task 1: 新增 typescript-conventions skill

**Files:**
- Create: `.cursor/skills/typescript-conventions/SKILL.md`
- Create: `.cursor/skills/typescript-conventions/reference.md`

- [x] **Step 1: 确认目录尚不存在**

```powershell
Test-Path .cursor/skills/typescript-conventions
```

Expected: `False`

- [x] **Step 2: 写入 SKILL.md**

创建 `.cursor/skills/typescript-conventions/SKILL.md`，全文如下：

```markdown
---
name: typescript-conventions
description: >-
  Use when 编写或修改 .ts / .tsx、声明或调整类型、使用 import type、as const、
  satisfies、处理 unknown、外部 JSON 或 catch，或不确定该用 type 还是 interface 时。
---

# TypeScript 写法约定

## Overview

约束 TypeScript **怎么写**：类型关键字、类型导入导出、可擦除语法、`unknown` 收窄、注解 / `satisfies` / `as`、判别联合。  
文件放哪、`types.ts` 何时建，见 **`module-file-layout`**。

**Violating the letter of the rules is violating the spirit of the rules.**

## 前置条件

采用方的 `tsconfig` 须开启（或等价约束）：

- `verbatimModuleSyntax`
- `erasableSyntaxOnly`

缺任一则先补编译选项，再写业务代码。路径见 [reference.md](reference.md)。

## When to Use

- 新建或修改 `.ts` / `.tsx`
- 声明 Props、领域模型、API 实体/入参、hook 返回值、store state
- 使用 `import type`、`as const`、`satisfies`
- 处理 `JSON.parse`、外部 JSON、`catch`
- 不确定该用 `type` 还是 `interface`

**When NOT**

- 只决定文件放哪个目录、要不要建 `types.ts` → `module-file-layout`
- 只改 Less / class → `css-module-less`
- 只对接 HTTP 模板 → `api-request`（类型语法仍遵守本 skill）

## Iron Law

```
NO any / enum / 无故 as 断言 IN 业务 TypeScript
纯类型导入导出 MUST 带 type
```

## 类型关键字

按语言能力选，不按页面或 API 场景选。

| 场景 | 写法 |
| --- | --- |
| 对象形状：Props、领域模型、API 实体/入参、路由元数据、hook 返回对象 | `interface` |
| 联合、字面量联合、元组、`Pick` / `Omit` 等工具类型结果、`(typeof X)[keyof typeof X]` | `type` |
| 需要 `extends` 第三方类型 | `interface` |
| 声明合并（给全局或第三方补字段） | 只能 `interface` |

```ts
export interface FooProps {
  loading: boolean;
}

export type LoadStatus = 'idle' | 'loading' | 'done';
```

## 导入导出

- 纯类型：`import type { Foo }`、`export type { Foo }`
- 值与类型同时引入：`import { fn, type Foo }`，或拆成两行
- 模块入口对外公开类型：`export type { Foo } from './types'`（落盘位置见 `module-file-layout`）

```ts
import { fetchFoo, type Foo } from './api';
import type { FooProps } from './types';

export type { FooProps } from './types';
```

## 可擦除语法与枚举

禁止：`enum`、带运行时代码的 `namespace`、构造函数参数属性、`import =` / `export =`、`<T>value` 断言。完整清单见 [reference.md](reference.md)。

```ts
export const XxxStatus = { Idle: 'idle', Done: 'done' } as const;
export type XxxStatusCode = (typeof XxxStatus)[keyof typeof XxxStatus];
```

取值用 `XxxStatus.Idle`，类型用 `XxxStatusCode`。

## unknown 与收窄

- 业务代码不用 `any`
- `JSON.parse`、`catch`、外部 JSON 先标 `unknown`，再用 `typeof` / `in` / `instanceof Error` 或 `value is Foo` 收窄
- 忽略回调返回值时，回调类型写 `void`
- 原始类型写 `string` / `number` / `boolean`，不用 `String` / `Number` / `Boolean`

```ts
function readMessage(err: unknown): string {
  if (err instanceof Error) {
    return err.message;
  }
  return '未知错误';
}
```

## 注解、satisfies、as

| 写法 | 何时用 |
| --- | --- |
| `const x: T = ...` | 就是要得到类型 `T` |
| `value satisfies T` | 校验形状且保留字面量推断 |
| `value as T` | 断言；仅当调用方确实比编译器知道更多（如 DOM 节点） |
| `as unknown as T` | 业务代码禁止 |
| `value!` | 能收窄就收窄 |

```ts
const handle = { title: '首页' } satisfies { title: string };
```

## 判别联合

互斥结果用共同判别字段。禁止把互斥字段全做成可选属性，再用 `!` 读取。

```ts
export type ReadResult =
  | { ok: true; text: string }
  | { ok: false; code: 'empty' | 'failed' };
```

## 存量与同文件一致性

- 不批量改造未改动的存量文件
- 新增类型声明按本 skill
- 修改已有声明时，只改语义相关字段；同一文件已使用的 `type` / `interface` 关键字保持不动，除非整文件一起对齐

## 自检

- [ ] 对象形状是否用 `interface`？联合与派生类型是否用 `type`？
- [ ] 纯类型导入导出是否带 `type`？
- [ ] 是否无 `enum`、无 `any`？
- [ ] 外部数据与 `catch` 是否先 `unknown` 再收窄？
- [ ] 对象字面量需要保真推断时是否用了 `satisfies`？
- [ ] 是否避免了 `as unknown as T` 与可收窄场景下的 `!`？
- [ ] 互斥结果是否用了判别联合？
- [ ] 文件落盘是否仍符合 `module-file-layout`？

细则与正反例见 [reference.md](reference.md)。
```

- [x] **Step 3: 写入 reference.md**

创建 `.cursor/skills/typescript-conventions/reference.md`，全文如下：

```markdown
# TypeScript 写法 — 细则与可改项

硬规则以 [SKILL.md](SKILL.md) 为准。本文件只补禁区、对照与收窄手法。

## 编译选项路径（可改项）

换项目时若配置文件名不同，**只改本表**；必须开启的选项不变。

| 项 | 默认 |
| --- | --- |
| 应用 tsconfig | `tsconfig.app.json` |
| Node / 工具 tsconfig | `tsconfig.node.json` |
| 必开选项 | `verbatimModuleSyntax`、`erasableSyntaxOnly` |

## erasableSyntaxOnly 禁区

下列语法在开启该选项时不可用：

| 禁止 | 替代 |
| --- | --- |
| `enum Direction { Up, Down }` | `as const` 对象 + 推导联合类型 |
| 带运行时代码的 `namespace` / `module` | ES 模块 |
| `constructor(public x: number)` 参数属性 | 在构造函数体内显式赋值 |
| `import foo = require('foo')` | `import foo from 'foo'` |
| `export = Foo` | `export default` / 具名导出 |
| `<number>value` 尖括号断言 | 不用断言；`.tsx` 中该写法本身也不可用 |

`verbatimModuleSyntax` 下：未标 `type` 的导入导出按值处理；只在类型位置使用的符号必须标 `type`。

## 注解 / satisfies / as

| | `const x: T = value` | `value as T` | `value satisfies T` |
| --- | --- | --- | --- |
| 是否按 `T` 检查赋值 | 是 | 只检查是否“看起来相关” | 是 |
| 结果类型 | `T`（细节被拓宽） | `T` | 保留 `value` 自身推断 |
| 对象字面量多余属性检查 | 有 | 无 | 有 |
| 适用 | 变量就该是 `T` | DOM、已在上一行校验过的边界 | 配置对象、路由 handle、查找表 |

```ts
// ✅ 校验且保留字面量
const routes = {
  home: { path: '/' },
} as const satisfies Record<string, { path: string }>;

// ❌ 用 as 跳过检查
const routes2 = {
  home: { path: '/' },
} as Record<string, { path: string }>;
```

## 收窄手法

| 输入 | 做法 |
| --- | --- |
| `unknown` | 先判断再使用，禁止直接点属性 |
| `JSON.parse(...)` | 先赋给 `unknown`，再守卫 |
| `catch (err)` | `err` 视为 `unknown`；`err instanceof Error` 后再读 `message` |
| 互斥对象 | 判别字段（如 `ok`、`status`）分支后读取该支字段 |
| 自定义判断 | `function isFoo(v: unknown): v is Foo` |

```ts
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
```

## 正反例

```ts
// ✅ 对象形状
export interface User {
  id: string;
  name: string;
}

// ✅ 联合
export type UserRole = 'admin' | 'guest';

// ❌ 业务代码
const data: any = JSON.parse(raw);

// ✅
const data: unknown = JSON.parse(raw);
if (isRecord(data)) {
  // use data after narrowing
}
```

```ts
// ❌ 互斥字段全可选，再靠 !
type BadResult = { ok: boolean; text?: string; code?: string };

// ✅ 判别联合
type GoodResult =
  | { ok: true; text: string }
  | { ok: false; code: string };
```
```

- [x] **Step 4: 核对文件存在且 description 只写触发条件**

```powershell
Test-Path .cursor/skills/typescript-conventions/SKILL.md
Test-Path .cursor/skills/typescript-conventions/reference.md
Select-String -Path .cursor/skills/typescript-conventions/SKILL.md -Pattern '^description:' -Context 0,4
```

Expected: 两个 `True`；description 含 `Use when`，不含「先写 skill 再改旧文件」这类流程摘要。

- [ ] **Step 5: Commit（仅当用户明确要求时）**

---

### Task 2: 新增 typescript-conventions Rule

**Files:**
- Create: `.cursor/rules/typescript-conventions.mdc`

- [x] **Step 1: 写入 Rule**

创建 `.cursor/rules/typescript-conventions.mdc`，全文如下：

```markdown
---
description: TypeScript 写法遵循 typescript-conventions skill；编辑 .ts/.tsx 时加载。
globs: src/**/*.{ts,tsx}
alwaysApply: false
---

# TypeScript 写法

编辑 `src` 下 `.ts` / `.tsx` 时：

1. **先读并遵守**项目 Skill：`.cursor/skills/typescript-conventions/SKILL.md`
2. 纯类型导入导出带 `type`；禁止 `enum` 与 `any`
3. 外部数据与 `catch` 先标 `unknown` 再收窄
4. 对象字面量需校验且保留推断时用 `satisfies`；禁止无故 `as` 与 `as unknown as T`
5. 对象形状用 `interface`；联合与派生类型用 `type`

目录与 `types.ts` 落盘以 `module-file-layout` 为准；TS 写法以 `typescript-conventions` 为准。
```

- [x] **Step 2: 核对 globs 与指向**

```powershell
Select-String -Path .cursor/rules/typescript-conventions.mdc -Pattern 'globs:|typescript-conventions/SKILL.md'
```

Expected: 命中 `globs: src/**/*.{ts,tsx}` 与 skill 路径。

- [ ] **Step 3: Commit（仅当用户明确要求时）**

---

### Task 3: 改写 module-file-layout，去掉语法教学

**Files:**
- Modify: `.cursor/skills/module-file-layout/SKILL.md`

- [x] **Step 1: 替换 frontmatter、标题、Overview、When to Use**

将文件开头至 `---`（When NOT 段落后的分隔线之前）替换为：

```markdown
---
name: module-file-layout
description: >-
  Use when 新建或重构组件/业务模块目录、编写 index.tsx 入口、types.ts 类型落盘、
  把单文件组件拆成文件夹模块、新建或迁移自定义 React hook
  （src/hooks、useXxx）时。
---

# 模块目录与文件落盘约定

## Overview

约束 `src/**` 下**组件与业务模块如何摆放**、**自定义 hook 落盘**，以及 **`types.ts` 何时建、放哪**。  
目标：一模块一文件夹，入口符合直觉，公开类型有固定落盘位置。  
类型关键字与导入导出写法见 **`typescript-conventions`**。

**Violating the letter of the rules is violating the spirit of the rules.**

---

## When to Use

- 新建页面、组件、业务子模块（可独立成模块的部分）
- 新建或迁移自定义 React hook（`useXxx`）
- 把 `Foo.tsx` 单文件拆成 `Foo/` 文件夹
- 新增对外类型，或调整 `types.ts` 是否建立
- 不确定类型该留在业务文件还是进 `types.ts`

**When NOT to use**

- 仅改样式写法/内联迁 Less → 用 `css-module-less`（本 skill 不管 class 与 `style` 取舍）
- 仅改 Markdown、配置文件
- 仅选择 `type` / `interface`、写 `import type` → 用 `typescript-conventions`
- 全局环境声明（`*.d.ts`）→ 不受本 skill 约束
- 纯接口对接模板 → 用 `api-request`
```

- [x] **Step 2: 改 hook 落盘中的类型行**

将：

```markdown
└── types.ts    # 对外 export type（有则建）
```

改为：

```markdown
└── types.ts    # 对外类型（有则建）
```

将：

```markdown
| 类型 | 对外 `export type` → 同目录 `types.ts`，入口 `export type { ... } from './types'` |
```

改为：

```markdown
| 类型 | 对外类型 → 同目录 `types.ts`，入口再导出公开类型 |
```

- [x] **Step 3: 用落盘约定替换「type 与 interface 放哪里」整节及示例、例外、自检**

从 `## 核心约定：type 与 interface 放哪里` 到文件末尾，替换为：

```markdown
## 核心约定：类型文件放哪里

### 一句话

- **对外类型、领域模型、跨文件复用类型** → 模块内 **`types.ts`**
- **仅当前业务/组件文件使用、且未导出的类型** → 可以写在该文件内部
- 一旦类型 **被导出或第二处引用** → 迁入 `types.ts`

### 决策表

| 场景 | 放置位置 |
| --- | --- |
| 联合、字面量联合、工具/交叉类型，且需对外或复用 | `types.ts` |
| 对外 Props、领域模型、树节点等共享结构 | `types.ts` |
| 仅本文件用的内部结构（含局部 Props） | 可留在 `index.tsx` / 业务 `.ts` |
| 子模块类型多且独立 | `components/<Name>/types.ts` |

### 入口再导出

对外暴露的类型从入口再导出。导入导出语法见 **`typescript-conventions`**。

```typescript
// ModuleName/index.tsx
import type { FooProps } from './types';

export type { FooProps } from './types';

function Foo(props: FooProps) {
  // ...
}

export default Foo;
```

---

## 示例

### ✅ 推荐：领域类型进 types.ts

```typescript
// ModuleName/types.ts
export interface TreeNode {
  key: string;
  title: string;
  isLeaf?: boolean;
  children?: TreeNode[];
}
```

### ✅ 推荐：仅本文件用的类型留在组件内

```typescript
// components/Foo/index.tsx
interface FooViewState {
  expanded: boolean;
}

function Foo(/* ... */) {
  // FooViewState 仅此处使用
}
```

若 Props 要对外或被测试/父模块引用：

```typescript
// components/Foo/types.ts
export interface FooProps {
  loading: boolean;
  // ...
}
```

### ❌ 避免

```typescript
// index.tsx — 不要把对外类型写在入口/业务实现文件里
export type CardStatus = 'ok' | 'fail';
```

```typescript
// helpers.ts — 多文件共用的结构不要散落
export interface SharedOptions { /* ... */ }
```

---

## 例外

- **未命名、未导出的内联对象类型**（函数参数旁）可留在实现处
- **极小局部类型**（如补全 `useState`）可内联；出现导出或第二处引用则抽到 `types.ts`
- **`*.d.ts` / 全局增强**不受本 skill 约束
- **极薄包装组件**（无独立类型、无同级 helper）可暂保持单文件；一旦加类型或拆逻辑，再文件夹化

---

## 新建 / 重构自检

- [ ] 是否一模块一文件夹，对外入口是否为 `index.tsx` / `index.ts`？
- [ ] 可复用 hook 是否落在 `src/hooks/<hookName>/`，入口是否为 `index.ts`？
- [ ] hook 对外类型是否在同目录 `types.ts` 并从入口再导出？
- [ ] 新增的对外 Props / 领域模型是否在模块 `types.ts`？
- [ ] 仅单文件内部且未导出的类型才留在业务文件？
- [ ] 跨文件复用或需导出的类型是否已迁入 `types.ts`？
- [ ] 公开类型是否从入口再导出？
- [ ] 未为「好看」无谓搬迁稳定旧文件；膨胀或新建时才文件夹化？
- [ ] 有 UI 的模块是否配备 `index.less`，且样式写法符合 `css-module-less`？
- [ ] 类型关键字与 `import type` 是否符合 `typescript-conventions`？

仓库内标杆路径见 [reference.md](reference.md)。
```

说明：入口示例仍出现 `import type` / `export type`，因为它是「入口再导出」的落盘示例，不是语法课。自检最后一项只指向新 skill。

- [x] **Step 4: 检索确认语法教学已去掉**

```powershell
Select-String -Path .cursor/skills/module-file-layout/SKILL.md -Pattern 'type 与 interface 分工','纯类型引用使用','核心约定：type 与 interface 放哪里'
```

Expected: 无命中。

- [ ] **Step 5: Commit（仅当用户明确要求时）**

---

### Task 4: 业务 skill 去重

**Files:**
- Modify: `.cursor/skills/api-request/SKILL.md`
- Modify: `.cursor/skills/form-antd/reference.md`
- Modify: `.cursor/skills/routing-react-router/reference.md`
- Modify: `.cursor/skills/state-management-zustand/reference.md`
- Modify: `.cursor/skills/state-management-zustand/SKILL.md`（仅目录表类型行改为落盘表述）

不改这些文件里的领域模板代码：`api-request/reference.md`、`form-antd/SKILL.md`、`routing-react-router/SKILL.md`。`state-management-zustand/SKILL.md` 骨架示例保持原样。

- [x] **Step 1: 改 api-request/SKILL.md**

删除请求层第 6 条整行：

```markdown
6. 状态码/枚举值用 `as const` 对象，**禁止 `enum`**（兼容 `erasableSyntaxOnly`）
```

对照表该行改为只保留成功码/公共类型领域约束：

```markdown
| `ResponseStructure` + `HttpStatus` | 局部类型 + 魔法数 |
```

Red Flags 该行改为：

```markdown
- `code === 0`
```

删除 Rationalizations 行：

```markdown
| 「enum 更清晰」 | 必须 `as const` |
```

- [x] **Step 2: 改 form-antd/reference.md 枚举行**

将：

```markdown
| 枚举 | `as const` 对象 + `XxxCode` 联合类型 | `RegexRuleEnableStatus` |
```

改为：

```markdown
| 状态取值 | 与实体同文件的命名常量对象 + `XxxCode` 类型名 | `RegexRuleEnableStatus` |
```

并在「与相邻 skill 的边界」表末追加：

```markdown
| `type` / `interface`、`import type`、`as const` 写法 | `typescript-conventions` |
```

- [x] **Step 3: 改 routing-react-router/reference.md**

将：

```markdown
| TypeScript | 严格模式；`handle` 用 `satisfies RouteMeta` 做类型收敛 |
```

改为：

```markdown
| 路由 handle | 必须符合 `RouteMeta` |
```

- [x] **Step 4: 改 state-management-zustand/reference.md**

将：

```markdown
| TypeScript | 严格模式，`Type` 与 action 签名分离到 `types.ts` |
```

改为：

```markdown
| 类型落盘 | State 与 action 签名写在同目录 `types.ts` |
```

- [x] **Step 5: 检索 api-request 语言禁令已去掉**

```powershell
Select-String -Path .cursor/skills/api-request/SKILL.md -Pattern '禁止 `enum`','erasableSyntaxOnly','enum 更清晰'
```

Expected: 无命中。

- [ ] **Step 6: Commit（仅当用户明确要求时）**

---

### Task 5: 交叉引用与模板索引

**Files:**
- Modify: `.cursor/skills/css-module-less/SKILL.md`
- Modify: `.cursor/rules/css-module-less.mdc`
- Modify: `.cursor/rules/form-antd.mdc`
- Modify: `.cursor/rules/routing-react-router.mdc`
- Modify: `.cursor/rules/state-management-zustand.mdc`
- Modify: `.cursor/templates/README.md`

- [x] **Step 1: 改 css-module-less 文末**

SKILL.md 将：

```markdown
- 本 skill 管**怎么写样式**；目录/类型仍以 `module-file-layout` 为准。
```

改为：

```markdown
- 本 skill 管**怎么写样式**；目录以 `module-file-layout` 为准；TS 写法以 `typescript-conventions` 为准。
```

Rule 将：

```markdown
目录结构仍以 `module-file-layout` 为准；样式写法以 `css-module-less` 为准。
```

改为：

```markdown
目录结构仍以 `module-file-layout` 为准；样式写法以 `css-module-less` 为准；TS 写法以 `typescript-conventions` 为准。
```

- [x] **Step 2: 业务 Rule 文末补一句**

`form-antd.mdc` 末行改为：

```markdown
接口写法以 `api-request` 为准；目录结构以 `module-file-layout` 为准；TS 写法以 `typescript-conventions` 为准；本仓取值见 `.cursor/skills/form-antd/reference.md`。
```

`routing-react-router.mdc` 末行改为：

```markdown
目录结构以 `module-file-layout` 为准；路由表写法以 `routing-react-router` 为准；TS 写法以 `typescript-conventions` 为准。
```

`state-management-zustand.mdc` 末行改为：

```markdown
目录结构以 `module-file-layout` 为准；store 内部写法以 `state-management-zustand` 为准；TS 写法以 `typescript-conventions` 为准。
```

- [x] **Step 3: 改 templates README**

将：

```markdown
**不需要 kit 的 Skill**：`api-request`、`module-file-layout`、`css-module-less` 等（无初始化落盘内容）。
```

改为：

```markdown
**不需要 kit 的 Skill**：`api-request`、`module-file-layout`、`css-module-less`、`typescript-conventions` 等（无初始化落盘内容）。
```

- [ ] **Step 4: Commit（仅当用户明确要求时）**

---

### Task 6: 验收并回写 spec

**Files:**
- Modify: `docs/superpowers/specs/2026-12-31-typescript-conventions-design.md`
- Modify: `docs/superpowers/plans/2026-12-31-typescript-conventions.md`（勾选完成项）

- [x] **Step 1: 文件与检索验收**

```powershell
Test-Path .cursor/skills/typescript-conventions/SKILL.md
Test-Path .cursor/skills/typescript-conventions/reference.md
Test-Path .cursor/rules/typescript-conventions.mdc
Select-String -Path .cursor/skills/module-file-layout/SKILL.md -Pattern 'type 与 interface 分工','纯类型引用使用 `import type`'
Select-String -Path .cursor/skills/api-request/SKILL.md -Pattern '禁止 `enum`','erasableSyntaxOnly'
git diff -- src
```

Expected:

- 三个 `True`
- 两处 `Select-String` 无命中
- `git diff -- src` 无输出

- [x] **Step 2: 确认新 skill 覆盖 spec 所列主题**

在 `.cursor/skills/typescript-conventions/SKILL.md` 中确认存在这些标题或关键词：`类型关键字`、`导入导出`、`可擦除语法`、`unknown`、`satisfies`、`判别联合`。

- [x] **Step 3: 将 spec 标为已实现**

把 `docs/superpowers/specs/2026-12-31-typescript-conventions-design.md` 状态改为 `已实现`，修订记录追加：

```markdown
| 2026-12-31 | 落地 `typescript-conventions` skill + Rule；目录/业务 skill 去掉 TS 语法教学；未改 `src` |
```

- [ ] **Step 4: Commit（仅当用户明确要求时）**

---

## Spec coverage（自检）

| Spec 要求 | Task |
|-----------|------|
| 新建 skill + reference | Task 1 |
| 新建 Rule，globs 为 `src/**/*.{ts,tsx}` | Task 2 |
| 硬规则：关键字、导入导出、可擦除语法、unknown、satisfies/as、判别联合 | Task 1 |
| module-file-layout 去掉语法教学 | Task 3 |
| 业务 skill 去重、模板保留 | Task 4 |
| css-module-less 与其它 Rule 交叉引用、templates README | Task 5 |
| 不改 `src`、验收检索、spec 标已实现 | Task 6 |
| 非目标：不改 tsconfig / 存量类型关键字 / 不做 kit | 全 Task 遵守 |

---

## Execution

Plan 完成后由用户选择：

1. **Subagent-Driven**（推荐）— 每 Task 新子代理 + 审阅
2. **Inline Execution** — 本会话按 executing-plans 连续执行
