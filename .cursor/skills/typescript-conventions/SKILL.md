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
