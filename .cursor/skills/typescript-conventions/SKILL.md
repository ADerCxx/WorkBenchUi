---
name: typescript-conventions
description: >-
  Use when 编写或修改 .ts / .tsx、声明或调整类型、使用 import type、as const、
  satisfies、处理 unknown、外部 JSON 或 catch、建模互斥或状态数据、写穷尽性 switch、
  在系统边界解析外部输入，或不确定该用 type 还是 interface 时。
---

# TypeScript 写法约定

## Overview

约束 TypeScript **怎么写**：类型关键字、类型导入导出、可擦除语法、`unknown` 收窄、注解 / `satisfies` / `as`、类型建模（判别联合 / 穷尽性 / 边界解析）。  
文件放哪、`types.ts` 何时建，见 **`module-file-layout`**。

**Violating the letter of the rules is violating the spirit of the rules.**

## 前置条件

采用方的 `tsconfig` 须开启（或等价约束）：

- `verbatimModuleSyntax`
- `erasableSyntaxOnly`

缺任一则先补编译选项，再写业务代码。路径见 [reference.md](reference.md)。

「类型建模」依赖 `strict`（含 `strictNullChecks`）：关闭时可选字段与必填字段无区别，判别联合失去约束力。TS 6.0 默认开启；更低版本须显式配置。

## When to Use

- 新建或修改 `.ts` / `.tsx`
- 声明 Props、领域模型、API 实体/入参、hook 返回值、store state
- 使用 `import type`、`as const`、`satisfies`
- 处理 `JSON.parse`、外部 JSON、`catch`
- 建模互斥数据、请求结果、事件 / 消息、hook 返回值
- 对联合类型分派；在入口接收外部数据
- 不确定该用 `type` 还是 `interface`

**When NOT**

- 只决定文件放哪个目录、要不要建 `types.ts` → `module-file-layout`
- 只改 Less / class → `css-module-less`
- 只对接 HTTP 模板 → `api-request`（类型语法仍遵守本 skill）
- store 的建法、订阅与更新方式 → `state-management-zustand`（状态类型写法仍遵守本 skill）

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

## 类型建模

先数状态，再写字段：n 个布尔或可选字段约有 2ⁿ 种组合，其中只有业务上说得通的组合才是合法状态。可选字段越多，非法组合越多，防御性 `if` 也越多。

目标：**让非法状态写不出来**。合法状态有多少种，类型就只允许多少种。

| 场景 | 写法 |
| --- | --- |
| 几个字段互斥、各带不同数据 | 判别联合：共同判别字段，每支只带自己的载荷 |
| 判别联合只有两支 | 判别字段用布尔字面量 `ok: true` / `ok: false` |
| 判别联合有三支及以上 | 判别字段用字符串字面量 `status: 'idle' \| 'loading' \| ...` |
| 所有支都需要的字段 | 放在联合外层的对象上 |
| 只有个别支才需要的字段 | 放进该支，不在外层声明成可选 |
| 能由其他字段算出的值 | 不声明字段，用到时计算 |

```ts
// ❌ 4 个字段 16 种组合，合法状态只有 3 种；isEmpty 可由 data.length 算出
interface BadViewState {
  loading: boolean;
  data?: Item[];
  error?: string;
  isEmpty?: boolean;
}

// ✅ 写不出「加载中却带着错误」这类组合
type ViewStatus =
  | { status: 'loading' }
  | { status: 'ready'; items: Item[] }
  | { status: 'failed'; message: string };

export interface ViewState {
  viewId: string; // 所有支都需要的字段放外层
  view: ViewStatus; // 互斥部分整体替换
}
```

禁止：用一组可选字段表达互斥数据，再靠 `!` 或 `if` 判空；给某一支挂上它不该有的字段；把某个状态才需要的字段留在外层做可选。

## 穷尽性

对判别联合分派时遍历判别字段，`default` 分支调用 `assertNever`。漏掉任何一支即编译失败（`TS2345`）。

```ts
function assertNever(x: never): never {
  throw new Error(`Unexpected: ${JSON.stringify(x)}`);
}

function renderStatus(s: ViewStatus): string {
  switch (s.status) {
    case 'loading':
      return '加载中';
    case 'ready':
      return `共 ${s.items.length} 条`;
    case 'failed':
      return s.message;
    default:
      return assertNever(s);
  }
}
```

禁止：`default` 里静默返回空值或 `undefined`；靠测试发现漏分支。

## 边界解析

外部数据进入业务代码前，在入口函数里**解析成精确类型**；业务代码只接收解析结果，不重复校验。

| 写法 | 评价 |
| --- | --- |
| `parseX(raw: unknown): X`，合法返回 `X`，否则抛错 | 校验结论留在类型里，下游无需判空 |
| `validateX(raw: unknown): boolean` 或返回 `void` | 校验结论没有留下，下游仍要判空 |
| `raw as X` | 断言不是校验，坏数据照样通过 |

需要解析的来源：`JSON.parse`、`postMessage`、`localStorage`、第三方系统的接口与回调、插件或模型输出。这些数据的内容没有保证，必须解析。

公司内部接口按类型声明信任，不加解析函数。字段出错代价高的关键业务（如资金、权限），在 `api-request` 的 API 函数内只解析关键字段，页面代码不重复校验。

```ts
export type Message =
  | { kind: 'text'; content: string }
  | { kind: 'image'; url: string };

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function parseMessage(raw: unknown): Message {
  if (isRecord(raw)) {
    if (raw.kind === 'text' && typeof raw.content === 'string') {
      return { kind: 'text', content: raw.content };
    }
    if (raw.kind === 'image' && typeof raw.url === 'string') {
      return { kind: 'image', url: raw.url };
    }
  }
  throw new Error('未知消息类型');
}
```

## 存量与同文件一致性

- 不批量改造未改动的存量文件
- 新增类型声明按本 skill
- 修改已有声明时，只改语义相关字段；同一文件已使用的 `type` / `interface` 关键字保持不动，除非整文件一起对齐
- 存量的可选字段堆叠不主动改造；修改到相关字段时再按「类型建模」调整

## 自检

- [ ] 对象形状是否用 `interface`？联合与派生类型是否用 `type`？
- [ ] 纯类型导入导出是否带 `type`？
- [ ] 是否无 `enum`、无 `any`？
- [ ] 外部数据与 `catch` 是否先 `unknown` 再收窄？
- [ ] 对象字面量需要保真推断时是否用了 `satisfies`？
- [ ] 是否避免了 `as unknown as T` 与可收窄场景下的 `!`？
- [ ] 互斥结果是否用了判别联合，每支只带自己的载荷？
- [ ] 能由其他字段算出的值是否没有再声明成字段？
- [ ] 联合分派是否遍历了判别字段并在 `default` 调用 `assertNever`？
- [ ] 外部数据是否在入口解析成精确类型，而非 `validate(): boolean` 或 `as`？
- [ ] 文件落盘是否仍符合 `module-file-layout`？

细则与正反例见 [reference.md](reference.md)。
