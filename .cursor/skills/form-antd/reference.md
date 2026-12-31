# 表单规范 · 本仓取值

> 本文件只记录 **WorkBench 当前事实**，供 SKILL.md 落地时对照。
> 与 SKILL.md 冲突时，以 SKILL.md 为准，并修正本文件。

## 技术栈事实

| 项 | 取值 | 来源 |
| --- | --- | --- |
| UI 库 | antd **6.5.2** | `package.json` |
| React | **19.2.7** | `package.json` |
| 请求 hook | ahooks **3.9.7**（`useRequest` / `useAntdTable`） | `package.json` |
| 表单实现 | AntD `Form` 原生，**无二次封装** | 全仓检索 |
| 提示方式 | 静态 `message.success / error / warning` | `RegexSettings`、`Workbench` |

**AntD 6 注意**：关闭即销毁的写法是 `destroyOnHidden`，不是 5.x 的 `destroyOnClose`。

## 现有表单清单

| 文件 | 类型 | 说明 |
| --- | --- | --- |
| `src/pages/RegexSettings/index.tsx` | 查询表单 + 编辑表单（Modal） | **唯一完整样本**，本 skill 的参照物 |

其余 `Form` 命中均为布局/无表单语义的组件，不算表单页。

> 样本单薄是事实：本 skill 的规则来自该样本 + AntD 通用约束，
> 后续新增表单页时若发现规则不适配，先改 SKILL.md 再改代码，不要私自破例。

## 类型落盘约定（与 `module-file-layout`、`api-request` 一致）

表单用到的类型**全部**放 `src/apis/<域>/types.ts`，不新建页面级 `types.ts`：

| 类型 | 命名 | 例 |
| --- | --- | --- |
| 查询表单值 | `XxxQueryForm`（字段可全可选） | `RegexRulesQueryForm` |
| 新增入参 | `XxxInsertParams` | `RegexRulesInsertParams` |
| 修改入参 | `XxxUpdateParams`（`id` 必填，其余可选） | `RegexRulesUpdateParams` |
| 实体 | `Xxx`（含 `id` / `createTime` 等只读字段） | `RegexRule` |
| 状态取值 | 与实体同文件的命名常量对象 + `XxxCode` 类型名 | `RegexRuleEnableStatus` |

**禁止 `Form.useForm<RegexRule>()`**：实体含只读字段，会被 `setFieldsValue` 带进 store。

查询字段命名沿用本仓约定：字符串模糊查询带 **`SearchParam`** 后缀
（`ruleNameSearchParam`），后端按此后缀识别模糊匹配。

## 值 → 控件映射（本仓实例）

| 字段 | 控件 | 适配写法 |
| --- | --- | --- |
| `enableStatus`（`0 \| 1`） | `Switch`（编辑）、`Select`（筛选） | `getValueFromEvent` + `getValueProps` |
| `filePattern` | `Input.TextArea rows={2}` | 自定义 `validator` 编译 `new RegExp()` |
| `folderName` | `Input` | 自定义 `validator` 做非空 `trim` 校验 |

## 提示与错误处理现状

- `main.tsx` **只包了 `ConfigProvider`，没有 `<App>`**
- 因此全仓使用静态 `message.xxx`，而非 `App.useApp()`
- 静态方法在 AntD 6 仍可用，但**读不到 `ConfigProvider` 的 theme/locale 上下文**
  （本项目只配了 token 与中文 locale，暂不影响显示）

**升级路径（未执行）**：若将来需要 `message` 吃到全局主题，在 `main.tsx` 里
`<ConfigProvider>` 内再包一层 `<App>`，并把 `message.xxx` 换成 `App.useApp()` 的 `message`。
这属于基础设施改动，不由某个业务页顺手做。

## 已知待修（记录，不在本 skill 改造中修）

`src/pages/RegexSettings/index.tsx` 存在两处与本规范冲突的写法：

| 位置 | 问题 | 对应规则 |
| --- | --- | --- |
| `openEdit`（~L146） | 只 `setFieldsValue(row)`，未先 `resetFields()` → 编辑不同条目时旧值残留 | 规则二 |
| `submitEdit`（~L152） | `await editForm.validateFields()` 无 `try/catch` → 校验失败产生 unhandled rejection | 规则三 |

修法见 SKILL.md 规则二 / 规则三的 ✅ 示例。属独立改动，可单独提交。

## 与相邻 skill 的边界

| 问题 | 归谁 |
| --- | --- |
| 表单调接口、API 函数写法 | `api-request` |
| 表单页文件/组件目录结构 | `module-file-layout` |
| 表单内 class 与 Less 写法 | `css-module-less` |
| 标题层级、说明文字排版 | `typography` |
| 校验器纯函数单测 | `vitest-pure-fn` |
| 查询表单的数据来源与分页 | `api-request`（`useAntdTable` 属请求 hook） |
| `type` / `interface`、`import type`、`as const` 写法 | `typescript-conventions` |
