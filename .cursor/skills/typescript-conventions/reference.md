# TypeScript 写法 — 细则与可改项

硬规则以 [SKILL.md](SKILL.md) 为准。本文件只补禁区、对照与收窄手法。

## 编译选项路径（可改项）

换项目时若配置文件名不同，**只改本表**；必须开启的选项不变。

| 项 | 默认 |
| --- | --- |
| 应用 tsconfig | `tsconfig.app.json` |
| Node / 工具 tsconfig | `tsconfig.node.json` |
| 必开选项 | `verbatimModuleSyntax`、`erasableSyntaxOnly` |
| 类型建模所需 | `strict`（TS 6.0 默认开启；更低版本显式配置） |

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
| 完整外部数据 | `parseX(raw: unknown): X`，逐字段校验后返回精确类型（见「类型建模细则」） |

```ts
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
```

## 类型建模细则

### 组合计数

| 字段关系 | 类型写法 | 取值数量 | 例子 |
| --- | --- | --- | --- |
| 同时拥有 | 对象 / 元组 | 各字段取值数**相乘** | `{ loading: boolean; data?: Item[]; error?: string }` 约 2×2×2 = 8 种组合 |
| 带标签多选一 | 判别联合 | 各支取值数**相加** | `{ status: 'loading' } \| { status: 'ready'; items: Item[] } \| { status: 'failed'; message: string }` 恰好 3 种形态 |

所有支都需要的字段，放在联合外层或写进每一支，取值数量相同；选重复更少的那种。

### 存量改造步骤

| 步骤 | 做法 |
| --- | --- |
| 1 | 列出业务上真实存在的状态，每个状态一行 |
| 2 | 写出每个状态各自需要的数据 |
| 3 | 只属于个别状态的字段挪进对应支；所有状态都需要的字段留在外层 |
| 4 | 删掉能由其他字段算出的字段 |
| 5 | 分派处改为遍历判别字段 + `assertNever`，按编译错误逐处补齐 |

```ts
// ❌ 改造前：状态枚举 + 一堆可能为空的字段
type ConnState = 'connecting' | 'connected' | 'disconnected';

interface BadConnInfo {
  state: ConnState;
  server: string;
  sessionId: string | null;
  whenDisconnected: number | null;
}

// ✅ 改造后：每支只带自己的数据
type ConnInfo =
  | { state: 'connecting'; server: string; whenInitiated: number }
  | { state: 'connected'; server: string; sessionId: string }
  | { state: 'disconnected'; server: string; whenDisconnected: number };
```

新增状态时只加一支，不把既有支的必填字段改成可选；否则依赖该字段的代码会失去编译期保证。

### store 中的判别联合

`zustand` 的 `set` 是浅合并，判别联合需要整体替换子对象。

```ts
// ❌ 状态与数据平铺，能写出「失败却带着数据」
set({ status: 'failed', error: message });

// ❌ 只改判别字段，载荷残留
set({ view: { ...get().view, status: 'failed' } });

// ✅ 整支替换
set({ view: { status: 'failed', message } });
```

store 中的请求状态同样按本节写法；`set` 用法与订阅见 `state-management-zustand`。

### 适用边界

| 情况 | 做法 |
| --- | --- |
| 字段之间确实可以同时出现 | 用普通 `interface`，可选字段是合理的 |
| 分支由插件等外部扩展、频繁增删 | `default` 写明确的降级逻辑，不强制穷尽 |
| 校验规则复杂 | 用校验库产出精确类型，原则相同 |
| 公司内部的普通接口 | 信任类型声明，不加解析函数 |
| 内部接口中出错代价高的关键字段 | 只在 API 函数内解析这些字段 |
| 第三方系统的接口与回调 | 在调用它的函数内解析，不交给页面 |

### 解析的位置

- 解析只做一次，尽量靠近数据进入系统的位置
- 解析之前的代码只出现 `unknown`，解析之后不再出现
- 禁止把校验散落在业务逻辑各处（每处只查一两个字段，没有一处完整校验）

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

```ts
// ❌ 校验结论没有留在类型里，后续仍靠断言
function isMessage(raw: unknown): boolean {
  return typeof raw === 'object' && raw !== null && 'kind' in raw;
}
const message = raw as Message;

// ✅ 解析函数直接返回精确类型
const message2 = parseMessage(raw);
```

## 依据

| 规则 | 出处 |
| --- | --- |
| 类型建模、让非法状态不可表示 | Yaron Minsky, [Effective ML Revisited](https://blog.janestreet.com/effective-ml-revisited/) |
| 边界解析、校验信息丢失 | Alexis King, [Parse, don't validate](https://lexi-lambda.github.io/blog/2019/11/05/parse-don-t-validate/) |
| 判别联合与收窄 | [TypeScript Handbook: Narrowing](https://www.typescriptlang.org/docs/handbook/2/narrowing.html#discriminated-unions) |
