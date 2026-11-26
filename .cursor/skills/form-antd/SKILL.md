---
name: form-antd
description: >-
  Use when 新增或修改 AntD 表单（Form.useForm / Form.Item）、做查询筛选表单、
  Modal/Drawer 内的新建编辑表单、写校验规则（rules / validator）、处理表单联动、
  或表单提交与错误提示时。
---

# AntD 表单与校验规范

## Overview

约束 AntD 表单的**两种形态**（查询表单 / 编辑表单）、**校验写法**、**提交与错误提示分工**。

表单是"AI 自由发挥重灾区"：能跑不等于对——校验绕过、值残留、错误弹两遍、重复提交，
这些**都不报错**，但都是线上问题。

**Violating the letter of the rules is violating the spirit of the rules.**

---

## When to Use

- 新增/修改任何 `Form`、`Form.Item`、`Form.useForm`
- 列表页顶部的查询筛选条件
- Modal / Drawer 里的新建、编辑表单
- 写 `rules`、自定义 `validator`、跨字段联动校验
- 表单提交、加载态、提交后刷新列表

**When NOT to use**

- 只改表单的样式/间距 → 用 `css-module-less`
- 只对接接口本身 → 用 `api-request`（本 skill 管"表单怎么调它"）
- 表单页放进哪个目录、怎么拆文件 → 用 `module-file-layout`
- 纯展示型筛选（如 Tabs、Segmented 直接改 URL 参数）→ 不涉及 Form

---

## Iron Law

```
NO 表单代码 WITHOUT 先判断「这是查询表单还是编辑表单」
```

两者的**生命周期归属完全不同**：查询表单归 `useAntdTable`，编辑表单归你自己。
判断错 → 提交逻辑重复、重置失效、值残留。

---

## 第一原则：先分两类表单

| | 查询表单 | 编辑表单 |
| --- | --- | --- |
| 场景 | 列表页顶部的筛选条件 | Modal / Drawer 内新增或编辑 |
| Form 实例 | `Form.useForm<TQuery>()` → **交给 `useAntdTable`** | `Form.useForm<TForm>()`，自己管 |
| 提交方式 | `search.submit`（ahooks 提供） | `validateFields()` 后手动调 API |
| 重置方式 | `search.reset`（ahooks 提供） | `resetFields()` 手动 |
| 是否写 `onFinish` | ❌ **不写** | ❌ 也不写（Modal 用 `onOk`） |
| 初始值 | 无需（默认空） | 打开时必须 reset + set |

**一句话**：查询表单"交给 ahooks"，编辑表单"自己接管"，不要混着写。

---

## 硬规则

### 规则一：查询表单完整交给 `useAntdTable`，不要自己写提交

```tsx
// ✅ 正确
const [filterForm] = Form.useForm<FooQueryForm>();
const { tableProps, search, refresh } = useAntdTable(FooQueryApi, {
  form: filterForm,
  defaultPageSize: 10,
});
// 查询按钮：onClick={search.submit}；重置按钮：onClick={search.reset}

// ❌ 错误：手写 onFinish + 自己维护 page/pageSize + 自己 setState 数据
<Form onFinish={(v) => { setList(await FooQueryApi(v)) }}>
```

**为什么**：`useAntdTable` 已经把「表单值 + 分页 + 刷新」串起来了。手写一遍等于重造，
且分页与筛选状态一定会不同步（改了筛选没回第一页、重置后页码还停在第 3 页）。

---

### 规则二：编辑表单「打开时先 reset 再 set」，关掉不手动清

```tsx
// ✅ 正确
const openCreate = () => {
  setEditing(null);
  editForm.resetFields();                                    // 必须第一步
  editForm.setFieldsValue({ enableStatus: Status.Enable });   // 再设默认值
  setOpen(true);
};

const openEdit = (row: Foo) => {
  setEditing(row);
  editForm.resetFields();          // ← 缺这行就会出现"上一个条目的值残留"
  editForm.setFieldsValue(row);
  setOpen(true);
};

// ❌ 错误：只 setFieldsValue(row)
```

**为什么**：`Form` 实例的 store 与组件挂载**不是同一生命周期**。`Modal` 加 `destroyOnHidden`
只卸载了 DOM，`form` 实例里的值仍按字段 `preserve` 保留。若新条目某字段为空，
它会静默继承上一条的值——用户看到"新建表单里带着别人的数据"。

**配套要求**：编辑用 Modal 必须写 `destroyOnHidden`（AntD 6 写法，旧版是 `destroyOnClose`）。

---

### 规则三：`validateFields()` 必须接住 rejection

```tsx
// ✅ 正确：Modal onOk 里用 try/catch，校验失败什么也不做
const submit = async () => {
  let values: FooForm;
  try {
    values = await editForm.validateFields();
  } catch {
    return; // 字段级红字已由 Form 展示，这里只需要停下来
  }
  runCreate(values);
};

// ❌ 错误：直接 await，失败时抛出未捕获的 Promise rejection
const submit = async () => {
  const values = await editForm.validateFields();
  runCreate(values);
};
```

**为什么**：`validateFields()` 校验失败是 **reject**，不是返回 `false`。不 catch 会造成
控制台 `Uncaught (in promise)`（测试环境里还会让用例变红），而且后续代码在语义上"以为成功了"。

**注意**：只 `catch { return }`，**不要**在 catch 里 `message.error('请检查表单')`——见规则五。

---

### 规则四：校验只写在 `rules`，提交处不做二次 if

```tsx
// ✅ 正确：规则集中在 Form.Item
<Form.Item
  name="folderName"
  label="目录名"
  rules={[{ required: true, validator: validateFolderName }]}
>
  <Input placeholder=".cursor" />
</Form.Item>

// ❌ 错误：提交处再判断一遍
if (!values.folderName) {
  message.error('请输入目录名');
  return;
}
```

**为什么**：提交处的 `if` 不会把红字标在对应字段上，用户不知道错在哪个框；
两处判断还会随需求变更逐渐不一致（改了一处忘另一处）。

**同理**：数据归一（`trim`、`Number()`）优先放在 `validator` 或 `normalize` 里，
不要散落在提交函数中——散落的 `String(v ?? '').trim()` 早晚漏字段。

---

### 规则五：错误提示三层分工，同一条错误只出现一次

| 层级 | 谁负责 | 表现 |
| --- | --- | --- |
| 字段级 | `Form.Item rules` | 输入框下方红字，**不弹 toast** |
| 请求级 | `useRequest` 的 `onError` | `message.error(e.message)` 一次 |
| 页面级 | 路由 `errorElement` | 整页错误页（见 `routing-react-router`） |

```tsx
// ✅ 正确：成功与失败由 mutation 统一出
const { run, loading } = useRequest(FooInsertApi, {
  manual: true,
  onSuccess: () => {
    message.success('已保存');
    setOpen(false);
    refresh();
  },
  onError: (e) => message.error(e.message),
});
```

**禁止**：
- 校验失败弹 toast（红字已经说明问题）
- `onError` 里既 `message.error` 又 `throw` 给上层再弹一次
- 在 API 函数内部弹 toast（`api-request` 规定 API 只 `reject(new Error(msg))`，不碰 UI）

---

### 规则六：值类型 ≠ 控件类型时，用 `getValueProps` / `getValueFromEvent`

布尔控件 ↔ 枚举/数字字段，是表单值错乱的第二高发区。

```tsx
// ✅ 正确：Switch 的 boolean 与后端枚举互转
<Form.Item
  name="enableStatus"
  label="启用"
  getValueFromEvent={(checked: boolean) =>
    checked ? Status.Enable : Status.Disable
  }
  getValueProps={(value: Status) => ({ checked: value === Status.Enable })}
>
  <Switch />
</Form.Item>

// ❌ 错误：直接 <Switch />，提交出去的是 true / false，后端收到非法枚举
```

**为什么**：`Form.Item` 默认把控件 `onChange` 的第一个参数直接写进 store。
`Switch` 给的是 `boolean`，`Checkbox` 给的是 `{ target: { checked } }`（需 `valuePropName="checked"`），
`Upload` 给的是文件数组——不显式适配，类型断言能骗过 TS，骗不过接口。

---

### 规则七：提交中必须防重复提交

```tsx
// ✅ 正确
<Modal confirmLoading={creating || updating} onOk={submit} ... />
<Button type="primary" htmlType="submit" loading={creating}>保存</Button>

// ❌ 错误：提交按钮不限流，用户连点两次 → 两条脏数据
```

**为什么**：表单提交是"写操作"，重复提交代价是脏数据，不是多一次请求。
`loading` / `confirmLoading` 是唯一的 UI 层保护；接口幂等不能当默认假设。

---

### 规则八：表单值类型与实体类型分开

```tsx
// ✅ 正确
export interface FooForm {        // 只含用户可填字段
  ruleName: string;
  filePattern: string;
}
export interface Foo {            // 实体：含 id、updateTime 等只读字段
  id: string;
  ruleName: string;
  updateTime: string;
}

const [form] = Form.useForm<FooForm>();

// ❌ 错误：Form.useForm<Foo>()，然后提交时手动剥 id / updateTime
```

**为什么**：`Form.useForm<Foo>()` 会让"实体字段"看起来可填，编辑时 `setFieldsValue(row)`
把 `id`、`updateTime` 也塞进 store，提交时再手动删——漏删就是把只读字段回写给后端。

---

## 校验器速查

| 需求 | 写法 |
| --- | --- |
| 必填 | `{ required: true, message: '请输入名称' }` |
| 长度 | `{ min: 1, max: 64, message: '1-64 个字符' }` |
| 格式 | `{ pattern: /^[a-z]+$/, message: '仅小写字母' }` |
| 自定义同步 | `{ validator: (_, v) => v?.trim() ? Promise.resolve() : Promise.reject(new Error('...')) }` |
| 自定义异步 | `validator` 里 `await XxxCheckApi(v)`，冲突则 `Promise.reject` |
| 跨字段 | 被依赖字段加 `dependencies={['startTime']}`，或 `Form.useWatch` 取值 |
| 失焦即校验 | `validateTrigger="onBlur"`（默认 `onChange`，长表单建议 `onBlur` 降噪） |
| 只在提交时校验 | `validateTrigger={[]}` + 依赖 `validateFields` |

**校验器三条纪律**：

1. 失败**必须** `Promise.reject(new Error('给人看的中文话'))`——返回 `false` 不生效
2. 文案是人类语言，不要 `"invalid input"`、不要把异常对象 `String(e)` 丢给用户
3. 校验器保持**纯函数**（放页面文件顶部或 `validators.ts`），便于用 `vitest-pure-fn` 单测

```tsx
/** 文件正则字面量是否可编译 */
function validateFilePattern(_: unknown, value: string) {
  if (!value) return Promise.reject(new Error('请输入文件正则'));
  try {
    new RegExp(value);
    return Promise.resolve();
  } catch {
    return Promise.reject(new Error('正则语法无效'));
  }
}
```

---

## 布局与控件选择

| 场景 | 约定 |
| --- | --- |
| 列表页筛选 | `<Form layout="inline">`，每个 `Form.Item` 给 `label`，按钮放独立 `Form.Item` |
| Modal / Drawer 编辑 | `<Form layout="vertical">`，说明性文字用 `extra`，不要塞 `placeholder` 里 |
| 长表单分组 | 用 `Typography.Title level={5}` + 分隔线，不要嵌套第二个 `Form` |
| 字段宽度 | 用 CSS Module 类控制（`className={styles.keywordInput}`），不要 `style={{}}` |
| 提示文案 | 悬停解释用 `Tooltip` + `QuestionCircleOutlined`，表单内用 `extra` |
| 开关型筛选 | `Select allowClear`（含"全部"语义）优于 `Switch`——Switch 表达不了"不限" |

---

## 提交路径模板（编辑表单）

```tsx
const [form] = Form.useForm<FooForm>();
const [open, setOpen] = useState(false);
const [editing, setEditing] = useState<Foo | null>(null);

const { run: runCreate, loading: creating } = useRequest(FooInsertApi, {
  manual: true,
  onSuccess: () => { message.success('已新建'); setOpen(false); refresh(); },
  onError: (e) => message.error(e.message),
});

const submit = async () => {
  let values: FooForm;
  try {
    values = await form.validateFields();
  } catch {
    return;
  }
  if (editing) runUpdate({ id: editing.id, ...values });
  else runCreate(values);
};
```

**顺序不可换**：校验 → 组装 payload → 分发创建/更新。
不要把 `runCreate` 写在 `onFinish` 里（Modal 场景没有原生 submit 事件）。

---

## 对照：正确 vs 违规

| 正确 | 违规 |
| --- | --- |
| 查询表单 `form` 传给 `useAntdTable` | 手写 `onFinish` + 自己存列表 |
| 打开 Modal：`resetFields()` → `setFieldsValue()` | 只 `setFieldsValue()`，值残留 |
| `await validateFields()` 包 `try/catch` | 裸 `await`，未捕获 rejection |
| 校验全在 `rules` | 提交处 `if (!values.x) message.error(...)` |
| 字段级红字 + 请求级 toast，各管一层 | 校验失败也弹 toast，一次错弹两遍 |
| `Switch` 配 `getValueProps` 互转 | `Switch` 直连枚举字段 |
| `Form.useForm<TForm>()` | `Form.useForm<Entity>()` 后手动删只读字段 |
| 提交按钮 `loading` | 可连点，重复入库 |

---

## Common Mistakes

- 查询表单和编辑表单共用一个 `Form.useForm()` → 筛选值污染编辑值
- `Modal` 用 `open` 控制但忘了 `destroyOnHidden`，关闭后 DOM 与值都在
- `Form.Item` 忘了 `name` → 字段值永远不进 store，提交时"神秘缺失"
- 需要 `dependencies` 却用 `useWatch` 监听整个 form → 每次输入全表单重渲染
- 校验器里直接 `throw` 而非 `Promise.reject` → 部分场景不显示红字
- 异步校验没做并发保护 → 快速输入时旧结果覆盖新结果
- 提交成功后忘了 `refresh()` → 列表看不到刚保存的数据
- 删除操作用 `Modal` 二次确认，而不用 `Popconfirm`（轻量确认用 Popconfirm）

---

## Red Flags — STOP

- 在 `onFinish` 里调接口，而 `form` 同时传给了 `useAntdTable`
- `openEdit` 里没有 `resetFields()`
- `validateFields()` 外面没有 `try/catch`
- 提交函数里出现 `if (!values.xxx)` 这类校验
- `catch` 块里 `message.error('请检查表单')`
- `Switch` / `Checkbox` 未做值适配就绑定枚举或对象字段
- `Form.useForm<实体类型>()` 且提交时手动 `delete payload.id`
- 提交按钮没有 `loading` / `confirmLoading`

**出现任一：停下来，按上面对应规则改写。**

---

## Rationalizations

| Excuse | Reality |
| --- | --- |
| 「查询表单自己写 onFinish 更灵活」 | 分页与筛选状态必然不同步，`useAntdTable` 已经处理好了 |
| 「新建时字段都有默认值，不用 reset」 | 默认值会变，字段会增删；reset 是一次性的保险 |
| 「校验失败不会真抛出去」 | 会，而且是 unhandled rejection，测试环境直接红 |
| 「提交处再判一次更保险」 | 用户看不到红字，是"更保险"的反面 |
| 「校验失败给个 toast 更醒目」 | 红字已在字段下方，重复提示反而干扰 |
| 「Switch 直接绑布尔，后端能兼容」 | 枚举契约就是枚举，兼容是后端的妥协不是约定 |
| 「类型断言一下就行」 | 断言骗过 TS，骗不过运行时和接口 |
| 「连点两次概率很低」 | 写操作重复提交的代价是脏数据，不是多一次请求 |
