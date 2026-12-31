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
