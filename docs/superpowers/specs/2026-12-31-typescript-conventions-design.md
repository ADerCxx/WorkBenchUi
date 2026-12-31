# TypeScript 写法规范 Skill

日期：2026-12-31  
状态：已实现

## 目标

把 TypeScript 语法约定从目录/业务 skill 中拆出，落成独立 skill `typescript-conventions`，并配一条短 Rule。  
`module-file-layout` 只规定路径与文件摆放；TS 怎么写以新 skill 为准。写法对齐 TypeScript 官方手册与本仓已开启的编译选项。

### 成功标准

1. 存在 `.cursor/skills/typescript-conventions/SKILL.md` 与同目录 `reference.md`
2. 存在 `.cursor/rules/typescript-conventions.mdc`，编辑 `src/**/*.{ts,tsx}` 时指向该 skill
3. `module-file-layout` 不再讲解 `type` / `interface` 分工、`import type` 等语法
4. `api-request`、`form-antd`、`routing-react-router`、`state-management-zustand` 不再把 TS 语法当作各自领域规则来教；领域模板中的示例代码可保留
5. 新 skill 覆盖：类型关键字选择、类型导入导出、可擦除语法、`unknown` 收窄、注解 / `satisfies` / `as`、判别联合
6. 本切片不改 `src/**` 存量业务代码，不回头改历史业务 design / plan

## 非目标

- 批量把存量 `type` Props 改成 `interface`
- 修改 `tsconfig`、ESLint 规则或新增 TypeScript 依赖
- 编写 TypeScript 教程或覆盖泛型、条件类型、声明文件的完整手册
- 为该 skill 制作安装 kit（无初始化落盘文件）
- 改 `src` 下任何实现、测试或样式

## 决策

| 决策点 | 选择 | 说明 |
|--------|------|------|
| Skill 名 | `typescript-conventions` | 项目 skill，路径 `.cursor/skills/typescript-conventions/` |
| 职责 | 只约定 TS 写法 | 文件放哪仍由 `module-file-layout` 管 |
| Rule | 新增短 Rule | `globs: src/**/*.{ts,tsx}`，改这些文件时先读 skill |
| 类型关键字 | 按语言能力选 | 对象形状用 `interface`；联合、字面量、元组、工具类型与从值推导用 `type` |
| 存量代码 | 不改 | 新写按新约定；改已有声明时不借机改 `type`/`interface` 关键字 |
| 原 skill 去重 | 删语言教学，留领域模板 | 模板里可以继续出现 `interface`、`as const`、`satisfies` |
| 篇幅 | SKILL + reference | 硬规则与最小示例进 SKILL；对照表、禁区清单进 reference |
| kit | 不需要 | 与 `api-request`、`module-file-layout` 同类，直接提供 skill |

## 职责边界

| 规范 | 管什么 |
|------|--------|
| `module-file-layout` | 一模块一文件夹、入口文件、`types.ts` 文件名与落盘、局部未导出类型可否留在实现文件、入口 re-export 公开类型 |
| `typescript-conventions` | `type`/`interface`、`import type`/`export type`、`as const`、`satisfies`、`unknown`、断言、判别联合，以及与 `verbatimModuleSyntax` / `erasableSyntaxOnly` 对齐 |
| `api-request` 等业务 skill | 各自领域流程与模板；语言细则不再复述 |

`module-file-layout` 仍可写：对外/复用类型进 `types.ts`；未 export 且仅本文件使用的类型可留在实现文件。不再讨论该用 `type` 还是 `interface`。

## 新 Skill 内容

### 触发（description）

编写或修改 `.ts` / `.tsx`；声明或调整类型；使用 `import type`、`as const`、`satisfies`；处理 `unknown`、外部 JSON、`catch`；或不确定该用 `type` 还是 `interface` 时。

### 前置条件

采用方的 `tsconfig` 须开启（或等价约束）：

- `verbatimModuleSyntax`
- `erasableSyntaxOnly`

缺任一则先补编译选项，再按本 skill 写业务代码。

### 硬规则

**类型关键字**

| 场景 | 写法 |
|------|------|
| 对象形状：Props、领域模型、API 实体/入参、路由元数据、hook 返回对象 | `interface` |
| 联合、字面量联合、元组、`Pick`/`Omit` 等工具类型结果、`(typeof X)[keyof typeof X]` | `type` |
| 需要 `extends` 第三方类型 | `interface` |
| 声明合并（给全局或第三方补字段） | 只能 `interface` |

**导入导出**

- 纯类型：`import type { Foo }`、`export type { Foo }`
- 值与类型同时引入：`import { fn, type Foo }`，或拆成两行
- 模块入口对外公开类型：`export type { ... }`（落盘位置见 `module-file-layout`）

**可擦除语法**

禁止：`enum`、带运行时代码的 `namespace`、构造函数参数属性、`import =` / `export =`、`<T>value` 断言。

枚举替代：

```ts
export const XxxStatus = { Idle: 'idle', Done: 'done' } as const;
export type XxxStatusCode = (typeof XxxStatus)[keyof typeof XxxStatus];
```

取值用 `XxxStatus.Idle`，类型用 `XxxStatusCode`。

**`unknown` 与收窄**

- 业务代码不用 `any`
- `JSON.parse`、`catch`、外部 JSON 先标 `unknown`，再用 `typeof` / `in` / `instanceof Error` 或 `value is Foo` 收窄
- 忽略回调返回值时，回调类型写 `void`
- 原始类型写 `string` / `number` / `boolean`，不用 `String` / `Number` / `Boolean`

**注解、`satisfies`、`as`**

| 写法 | 何时用 |
|------|--------|
| `const x: T = ...` | 就是要得到类型 `T` |
| `value satisfies T` | 校验形状且保留字面量推断 |
| `value as T` | 断言；仅当调用方确实比编译器知道更多（如 DOM 节点） |
| `as unknown as T` | 业务代码禁止 |
| `value!` | 能收窄就收窄 |

**判别联合**

互斥结果用共同判别字段，例如 `ok: true` / `ok: false`。禁止把互斥字段全做成可选属性，再用 `!` 读取。

### 存量与同文件一致性

- 不批量改造未改动的存量文件
- 新增类型声明按本 skill
- 修改已有声明时，只改语义相关字段；同一文件已使用的 `type`/`interface` 关键字保持不动，除非整文件一起对齐

### reference.md

放仍约束执行的细则：`erasableSyntaxOnly` 禁区清单、注解 / `satisfies` / `as` 对照、收窄手法、最小正反例。不写过程叙事。项目特异的 `tsconfig` 路径可写在 reference 并标明可改。

## Rule 内容

文件：`.cursor/rules/typescript-conventions.mdc`

- `globs`: `src/**/*.{ts,tsx}`
- `alwaysApply`: false
- 正文保持短约束：先读 skill；纯类型导入导出带 `type`；禁止 `enum` 与 `any`；外部数据先 `unknown` 再收窄；对象字面量优先 `satisfies`；目录落盘仍以 `module-file-layout` 为准

文风对齐现有 `.cursor/rules/css-module-less.mdc`。

## 现有 Skill / Rule 去重

| 文件 | 保留 | 删除或改写 |
|------|------|------------|
| `module-file-layout/SKILL.md` | 文件夹、入口、`types.ts` 落盘、局部类型、入口 re-export | description 与正文中的「type 与 interface 分工」、`import type` 教学、语法向 checklist；标题改为目录与文件摆放 |
| `module-file-layout/reference.md` | 路径与标杆 | 无需改硬规则 |
| `api-request/SKILL.md` | API 模板中的 `interface`、`import { type ResponseStructure }`、`HttpStatus` 取值 | 请求层「禁止 enum / erasableSyntaxOnly」；Rationalizations 中「enum 更清晰」；Red Flags 里仅为语言禁令的 `enum` 句。`code === 0` 作为成功码约定保留 |
| `api-request/reference.md` | 公共类型示例 | 不把 `as const` 再解释成语言课 |
| `form-antd/SKILL.md` | 表单值类型与实体类型分开的领域规则与示例 | 不新增 TS 语法课 |
| `form-antd/reference.md` | 类型落盘位置与命名 | 「枚举：`as const` 对象 + `XxxCode`」中的语言说明 |
| `routing-react-router/SKILL.md` | 路由模板中的 `as const`、`satisfies RouteMeta` | 不把 `satisfies` 写成路由 skill 自己的 TS 课 |
| `routing-react-router/reference.md` | 技术栈与路径 | 「TypeScript / satisfies」语言说明行；该行只保留路由 `handle` 必须符合 `RouteMeta` |
| `routing-react-router.mdc` | 叶子路由补 `handle` | 保留领域约束 |
| `state-management-zustand/SKILL.md` | store 目录、`types.ts`、入口再导出、骨架示例 | 目录表不再把 `export type` 写成 zustand 专属语法；骨架示例可保留 |
| `state-management-zustand/reference.md` | 路径与安装事实 | 「TypeScript / types.ts」中的语言说明；保留类型进 `types.ts` 的落盘事实 |
| `css-module-less/SKILL.md` 与其 Rule | 样式规则 | 文末「目录/类型仍以 module-file-layout 为准」改为：目录以 `module-file-layout` 为准，TS 写法以 `typescript-conventions` 为准 |
| 其它业务 Rule 文末 | 原有领域指向 | 补一句 TS 写法以 `typescript-conventions` 为准；不复制语法细则 |
| `.cursor/templates/README.md` | kit 分工 | 「不需要 kit 的 Skill」名单补上 `typescript-conventions` |

业务 skill 的领域模板示例不要求改成新的 `interface` 关键字；去重只拿掉语言教学。

## 验收

1. 新 skill、reference、Rule 三份文件存在，description 为触发条件，不含流程摘要
2. 在 `module-file-layout/SKILL.md` 中检索不到「type 与 interface 分工」「纯类型引用使用 `import type`」
3. 在 `api-request/SKILL.md` 中检索不到「禁止 `enum`」「erasableSyntaxOnly」
4. 编辑任意 `src/**/*.ts` 或 `*.tsx` 时，Rule 能指向 `typescript-conventions`
5. `git diff -- src` 为空
6. 本切片的 design / plan 已落盘；实现完成后将本 spec 状态改为「已实现」并追加修订记录

## 修订记录

| 日期 | 摘要 |
|------|------|
| 2026-12-31 | 初稿：拆出 `typescript-conventions` skill + Rule；按官方实践约定写法；只改规范文档，不改存量 `src` |
| 2026-12-31 | reference 收窄示例：`isRecord` 排除数组；`JSON.parse` 正例先守卫再使用 |
| 2026-12-31 | 落地 `typescript-conventions` skill + Rule；目录/业务 skill 去掉 TS 语法教学；未改 `src` |
| 2026-12-31 | zustand 目录表改为落盘表述，不再把 `export type` 写成 store 专属语法 |
