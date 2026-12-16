# 资料库管理页（Skills CRUD）Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 在主站新增 `/skill-library` 资料库管理页：筛选、分页、完整 CRUD、行内启停、Markdown 预览；数据经 `src/apis/skills/**` 内存 mock。

**Architecture:** 页面 `SkillLibrary` 用 `useAntdTable` 绑列表/筛选，写操作用 `useRequest` + `refresh`；预览用 Drawer + 现有 `MarkdownPreview`。API 按动作拆目录，列表返回 `PageResult`，mock 内过滤与切片，不调用 `request`。

**Tech Stack:** React 19、antd、ahooks（`useAntdTable` / `useRequest`）、现有 `MarkdownPreview`、Vitest（纯函数）。

**Spec:** `docs/superpowers/specs/2026-11-10-skill-library-design.md`

**Commit 约定：** 本仓库禁用 skills 自动提交；各 Task 的 Commit 步骤仅在用户明确要求时执行。

---

## File Structure

| 路径 | 职责 |
|------|------|
| `src/apis/skills/types.ts` | `SkillDoc`、分类/启停常量、筛选项与写操作入参 |
| `src/apis/skills/categoryLabel.ts` | 分类 code → 中文 label |
| `src/apis/skills/filterDocs.ts` | 列表过滤纯函数 |
| `src/apis/skills/store.ts` | mock 内存列表、种子、延迟 |
| `src/apis/skills/query/index.ts` | `SkillsQueryApi` |
| `src/apis/skills/insert/index.ts` | `SkillsInsertApi` |
| `src/apis/skills/update/index.ts` | `SkillsUpdateApi` |
| `src/apis/skills/delete/index.ts` | `SkillsDeleteApi` |
| `src/apis/skills/__tests__/categoryLabel.test.ts` | 分类 label 单测 |
| `src/apis/skills/__tests__/filterDocs.test.ts` | 过滤单测 |
| `src/pages/SkillLibrary/index.tsx` | 管理页 UI |
| `src/pages/SkillLibrary/index.less` | CSS Module 样式 |
| `src/pages/SkillLibrary/types.ts` | 页面级编辑 Form 类型（若与 API 入参分离） |
| `src/router/paths.ts` | `skillLibrary` 路径 |
| `src/router/routes.tsx` | lazy 挂载 |
| `src/router/menu.ts` | 菜单「资料库」 |

---

### Task 1: 类型、分类 label 与过滤纯函数（TDD）

**Files:**
- Create: `src/apis/skills/types.ts`
- Create: `src/apis/skills/categoryLabel.ts`
- Create: `src/apis/skills/filterDocs.ts`
- Create: `src/apis/skills/__tests__/categoryLabel.test.ts`
- Create: `src/apis/skills/__tests__/filterDocs.test.ts`

- [x] **Step 1: 写失败单测**

`src/apis/skills/__tests__/categoryLabel.test.ts`：

```ts
import { describe, expect, it } from 'vitest';
import { skillCategoryLabel } from '../categoryLabel';
import { SkillCategory } from '../types';

describe('skillCategoryLabel', () => {
  it.each([
    [SkillCategory.Analyze, '解析'],
    [SkillCategory.Workflow, '工作流'],
    [SkillCategory.Tool, '工具'],
    [SkillCategory.Other, '其他'],
  ] as const)('maps %s to %s', (code, label) => {
    expect(skillCategoryLabel(code)).toBe(label);
  });
});
```

`src/apis/skills/__tests__/filterDocs.test.ts`：

```ts
import { describe, expect, it } from 'vitest';
import { filterSkillDocs } from '../filterDocs';
import {
  SkillCategory,
  SkillEnableStatus,
  type SkillDoc,
} from '../types';

const docs: SkillDoc[] = [
  {
    id: '1',
    name: 'analyze-md',
    description: 'md',
    category: SkillCategory.Analyze,
    tags: ['md'],
    version: '1.0.0',
    content: '# a',
    enableStatus: SkillEnableStatus.Enable,
    updateTime: '2026-11-10 10:00:00',
  },
  {
    id: '2',
    name: 'tool-cli',
    category: SkillCategory.Tool,
    tags: [],
    version: '0.1.0',
    content: '# b',
    enableStatus: SkillEnableStatus.Disable,
    updateTime: '2026-11-10 11:00:00',
  },
];

describe('filterSkillDocs', () => {
  it('filters by name keyword (case-insensitive contains)', () => {
    expect(filterSkillDocs(docs, { nameSearchParam: 'ANALYZE' })).toHaveLength(
      1,
    );
  });

  it('filters by category', () => {
    expect(
      filterSkillDocs(docs, { category: SkillCategory.Tool }),
    ).toHaveLength(1);
  });

  it('filters by enableStatus', () => {
    expect(
      filterSkillDocs(docs, { enableStatus: SkillEnableStatus.Enable }),
    ).toHaveLength(1);
  });

  it('returns all when form empty', () => {
    expect(filterSkillDocs(docs, {})).toHaveLength(2);
  });
});
```

- [x] **Step 2: 跑测确认失败**

```powershell
cd D:\myComponent\WorkBench
yarn vitest run src/apis/skills/__tests__/categoryLabel.test.ts src/apis/skills/__tests__/filterDocs.test.ts
```

Expected: FAIL（模块不存在）。

- [x] **Step 3: 实现 types + 纯函数**

`src/apis/skills/types.ts`：

```ts
/** Skill 分类（固定枚举） */
export const SkillCategory = {
  Analyze: 'analyze',
  Workflow: 'workflow',
  Tool: 'tool',
  Other: 'other',
} as const;

export type SkillCategoryCode =
  (typeof SkillCategory)[keyof typeof SkillCategory];

/** 启用状态 */
export const SkillEnableStatus = {
  Disable: 0,
  Enable: 1,
} as const;

export type SkillEnableStatusCode =
  (typeof SkillEnableStatus)[keyof typeof SkillEnableStatus];

/** Skills 文档 */
export interface SkillDoc {
  id: string;
  name: string;
  description?: string;
  category: SkillCategoryCode;
  tags: string[];
  version: string;
  content: string;
  enableStatus: SkillEnableStatusCode;
  updateTime: string;
}

/** 列表筛选 */
export interface SkillsQueryForm {
  nameSearchParam?: string;
  category?: SkillCategoryCode;
  enableStatus?: SkillEnableStatusCode;
}

/** 新增入参 */
export interface SkillsInsertParams {
  name: string;
  description?: string;
  category: SkillCategoryCode;
  tags?: string[];
  version: string;
  content: string;
  enableStatus?: SkillEnableStatusCode;
}

/** 修改 / 启停入参 */
export interface SkillsUpdateParams {
  id: string;
  name?: string;
  description?: string | null;
  category?: SkillCategoryCode;
  tags?: string[];
  version?: string;
  content?: string;
  enableStatus?: SkillEnableStatusCode;
}

/** 批量删除入参 */
export interface SkillsDeleteParams {
  ids: string[];
}
```

`src/apis/skills/categoryLabel.ts`：

```ts
import { SkillCategory, type SkillCategoryCode } from './types';

const LABELS: Record<SkillCategoryCode, string> = {
  [SkillCategory.Analyze]: '解析',
  [SkillCategory.Workflow]: '工作流',
  [SkillCategory.Tool]: '工具',
  [SkillCategory.Other]: '其他',
};

/** 分类 code → 中文展示名 */
export function skillCategoryLabel(code: SkillCategoryCode): string {
  return LABELS[code];
}
```

`src/apis/skills/filterDocs.ts`：

```ts
import type { SkillDoc, SkillsQueryForm } from './types';

/** 按筛选条件过滤 Skills 列表（不切片分页） */
export function filterSkillDocs(
  docs: SkillDoc[],
  form: SkillsQueryForm,
): SkillDoc[] {
  const keyword = form.nameSearchParam?.trim().toLowerCase();
  return docs.filter((doc) => {
    if (keyword && !doc.name.toLowerCase().includes(keyword)) {
      return false;
    }
    if (form.category != null && doc.category !== form.category) {
      return false;
    }
    if (
      form.enableStatus != null &&
      doc.enableStatus !== form.enableStatus
    ) {
      return false;
    }
    return true;
  });
}
```

- [x] **Step 4: 跑测确认通过**

```powershell
yarn vitest run src/apis/skills/__tests__/categoryLabel.test.ts src/apis/skills/__tests__/filterDocs.test.ts
```

Expected: PASS。

- [ ] **Step 5: Commit（仅当用户明确要求时）**

---

### Task 2: 内存 store 与 CRUD API

**Files:**
- Create: `src/apis/skills/store.ts`
- Create: `src/apis/skills/query/index.ts`
- Create: `src/apis/skills/insert/index.ts`
- Create: `src/apis/skills/update/index.ts`
- Create: `src/apis/skills/delete/index.ts`

- [x] **Step 1: 实现 store**

`src/apis/skills/store.ts`：

```ts
import { filterSkillDocs } from './filterDocs';
import {
  SkillCategory,
  SkillEnableStatus,
  type SkillDoc,
  type SkillsInsertParams,
  type SkillsQueryForm,
  type SkillsUpdateParams,
} from './types';

const SEED: SkillDoc[] = [
  {
    id: 'skill-1',
    name: 'analyze-markdown',
    description: '解析 Markdown 文档结构',
    category: SkillCategory.Analyze,
    tags: ['markdown', 'preview'],
    version: '1.0.0',
    content:
      '---\nname: analyze-markdown\ndescription: 解析 Markdown\n---\n\n# Analyze Markdown\n\n提炼标题层级与关键段落。\n',
    enableStatus: SkillEnableStatus.Enable,
    updateTime: '2026-11-10 09:00:00',
  },
  {
    id: 'skill-2',
    name: 'workflow-review',
    description: '代码评审工作流',
    category: SkillCategory.Workflow,
    tags: ['review'],
    version: '0.2.0',
    content: '# Workflow Review\n\n按清单走查 PR。\n',
    enableStatus: SkillEnableStatus.Enable,
    updateTime: '2026-11-10 09:30:00',
  },
  {
    id: 'skill-3',
    name: 'tool-format',
    description: '格式化辅助',
    category: SkillCategory.Tool,
    tags: ['format'],
    version: '1.1.0',
    content: '# Tool Format\n\n统一缩进与换行。\n',
    enableStatus: SkillEnableStatus.Disable,
    updateTime: '2026-11-09 18:00:00',
  },
  {
    id: 'skill-4',
    name: 'other-notes',
    description: '杂项笔记',
    category: SkillCategory.Other,
    tags: [],
    version: '0.0.1',
    content: '# Notes\n\n临时备忘。\n',
    enableStatus: SkillEnableStatus.Enable,
    updateTime: '2026-11-08 12:00:00',
  },
];

let docs: SkillDoc[] = SEED.map((d) => ({ ...d, tags: [...d.tags] }));

/** 模拟网络延迟 */
export function delay(ms = 120): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

function nowText(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}

/** 查询（过滤后分页） */
export async function storeQuery(
  page: { current: number; pageSize: number },
  form: SkillsQueryForm,
): Promise<{ list: SkillDoc[]; total: number }> {
  await delay();
  const filtered = filterSkillDocs(docs, form);
  const start = (page.current - 1) * page.pageSize;
  return {
    list: filtered.slice(start, start + page.pageSize).map((d) => ({
      ...d,
      tags: [...d.tags],
    })),
    total: filtered.length,
  };
}

/** 新增 */
export async function storeInsert(
  params: SkillsInsertParams,
): Promise<SkillDoc> {
  await delay();
  const row: SkillDoc = {
    id: `skill-${Date.now()}`,
    name: params.name,
    description: params.description,
    category: params.category,
    tags: [...(params.tags ?? [])],
    version: params.version,
    content: params.content,
    enableStatus: params.enableStatus ?? SkillEnableStatus.Enable,
    updateTime: nowText(),
  };
  docs = [row, ...docs];
  return { ...row, tags: [...row.tags] };
}

/** 更新（合并字段） */
export async function storeUpdate(
  params: SkillsUpdateParams,
): Promise<SkillDoc> {
  await delay();
  const idx = docs.findIndex((d) => d.id === params.id);
  if (idx < 0) {
    return Promise.reject(new Error('记录不存在'));
  }
  const prev = docs[idx];
  const next: SkillDoc = {
    ...prev,
    name: params.name ?? prev.name,
    description:
      params.description === null
        ? undefined
        : (params.description ?? prev.description),
    category: params.category ?? prev.category,
    tags: params.tags ? [...params.tags] : prev.tags,
    version: params.version ?? prev.version,
    content: params.content ?? prev.content,
    enableStatus: params.enableStatus ?? prev.enableStatus,
    updateTime: nowText(),
  };
  docs = [...docs.slice(0, idx), next, ...docs.slice(idx + 1)];
  return { ...next, tags: [...next.tags] };
}

/** 批量删除 */
export async function storeDelete(ids: string[]): Promise<boolean> {
  await delay();
  const idSet = new Set(ids);
  const before = docs.length;
  docs = docs.filter((d) => !idSet.has(d.id));
  if (docs.length === before) {
    return Promise.reject(new Error('记录不存在'));
  }
  return true;
}
```

- [x] **Step 2: 实现四个 API 函数（不调用 request）**

`src/apis/skills/query/index.ts`：

```ts
import type { PageParams, PageResult } from '@/apis/types';
import { storeQuery } from '../store';
import type { SkillDoc, SkillsQueryForm } from '../types';

/**
 * 分页查询 Skills 文档列表（内存 mock）
 * 预留：GET /skills/query
 */
export async function SkillsQueryApi(
  page: PageParams,
  formData: SkillsQueryForm = {},
): Promise<PageResult<SkillDoc>> {
  return storeQuery(page, formData);
}
```

`src/apis/skills/insert/index.ts`：

```ts
import { storeInsert } from '../store';
import type { SkillsInsertParams } from '../types';

/**
 * 新建 Skills 文档（内存 mock）
 * 预留：POST /skills/insert
 */
export async function SkillsInsertApi(params: SkillsInsertParams) {
  return storeInsert(params);
}
```

`src/apis/skills/update/index.ts`：

```ts
import { storeUpdate } from '../store';
import type { SkillsUpdateParams } from '../types';

/**
 * 修改 / 启停 Skills 文档（内存 mock）
 * 预留：POST /skills/update
 */
export async function SkillsUpdateApi(params: SkillsUpdateParams) {
  return storeUpdate(params);
}
```

`src/apis/skills/delete/index.ts`：

```ts
import { storeDelete } from '../store';
import type { SkillsDeleteParams } from '../types';

/**
 * 批量删除 Skills 文档（内存 mock）
 * 预留：POST /skills/delete
 */
export async function SkillsDeleteApi(params: SkillsDeleteParams) {
  return storeDelete(params.ids);
}
```

- [ ] **Step 3: Commit（仅当用户明确要求时）**

---

### Task 3: SkillLibrary 页面

**Files:**
- Create: `src/pages/SkillLibrary/types.ts`
- Create: `src/pages/SkillLibrary/index.less`
- Create: `src/pages/SkillLibrary/index.tsx`

- [x] **Step 1: 页面类型与样式**

`src/pages/SkillLibrary/types.ts`：

```ts
import type {
  SkillCategoryCode,
  SkillEnableStatusCode,
} from '@/apis/skills/types';

/** 编辑表单值（不含 id / updateTime） */
export type SkillEditForm = {
  name: string;
  description?: string;
  category: SkillCategoryCode;
  tags?: string[];
  version: string;
  content: string;
  enableStatus: SkillEnableStatusCode;
};
```

`src/pages/SkillLibrary/index.less`：对齐 `RegexSettings/index.less`（`.page` / `.toolbar` / `.heading` / `.desc` / `.filterForm` / `.keywordInput` / `.enableSelect` / `.editForm`），另加：

```less
.categorySelect {
  width: 140px;
}

.previewDrawer {
  :global(.ant-drawer-body) {
    padding-top: 8px;
  }
}

.tagList {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}
```

- [x] **Step 2: 实现页面**

`src/pages/SkillLibrary/index.tsx` 要点（完整实现时按下列约束写全文件）：

- `Form.useForm<SkillsQueryForm>()` + `useAntdTable(SkillsQueryApi, { form: filterForm, defaultPageSize: 10 })`
- `Form.useForm<SkillEditForm>()`；`openCreate` / `openEdit` 均先 `resetFields` 再 `setFieldsValue`
- `submitEdit`：`try { await validateFields() } catch { return }`；再 `runCreate` / `runUpdate`
- 列：名称、分类（`skillCategoryLabel`）、标签（`Tag`）、版本、启用 `Switch`、更新时间、操作（预览 / 编辑 / 删除）
- 预览：`useState` 持有当前 `SkillDoc | null`；`Drawer` + `MarkdownPreview source={previewing.content}`
- Modal：`destroyOnHidden`；`confirmLoading={creating || updating}`
- 分类 options 用四项固定枚举；tags 用 `Select mode="tags"`
- Switch 表单项用 `getValueProps` / `getValueFromEvent` 绑 `SkillEnableStatus`
- 注释：模块用途说明

参考结构骨架：

```tsx
import { SkillsDeleteApi } from '@/apis/skills/delete';
import { SkillsInsertApi } from '@/apis/skills/insert';
import { SkillsQueryApi } from '@/apis/skills/query';
import { skillCategoryLabel } from '@/apis/skills/categoryLabel';
import {
  SkillCategory,
  SkillEnableStatus,
  type SkillDoc,
  type SkillsQueryForm,
} from '@/apis/skills/types';
import { SkillsUpdateApi } from '@/apis/skills/update';
import MarkdownPreview from '@/components/MarkdownPreview';
import { useAntdTable, useRequest } from 'ahooks';
import {
  Button,
  Drawer,
  Form,
  Input,
  Modal,
  Popconfirm,
  Select,
  Space,
  Switch,
  Table,
  Tag,
  Typography,
  message,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useState } from 'react';
import styles from './index.less';
import type { SkillEditForm } from './types';

const CATEGORY_OPTIONS = [
  { label: '解析', value: SkillCategory.Analyze },
  { label: '工作流', value: SkillCategory.Workflow },
  { label: '工具', value: SkillCategory.Tool },
  { label: '其他', value: SkillCategory.Other },
];

/** 资料库：管理 Skills 文档（内存 mock CRUD） */
function SkillLibrary() {
  // … filterForm / editForm / previewing / useAntdTable / useRequest …
  // … columns / JSX …
}

export default SkillLibrary;
```

- [ ] **Step 3: Commit（仅当用户明确要求时）**

---

### Task 4: 路由与菜单

**Files:**
- Modify: `src/router/paths.ts`
- Modify: `src/router/routes.tsx`
- Modify: `src/router/menu.ts`

- [x] **Step 1: paths**

在 `PATHS` 增加：

```ts
  /** 资料库（Skills 文档） */
  skillLibrary: '/skill-library',
```

- [x] **Step 2: routes**

- `const SkillLibrary = lazy(() => import('@/pages/SkillLibrary'));`
- 在 `MainLayout` children、`regexSettings` 路由旁增加：

```tsx
{
  path: childPath(PATHS.skillLibrary),
  element: <SkillLibrary />,
  handle: { title: '资料库' } satisfies RouteMeta,
},
```

- [x] **Step 3: menu**

```ts
{ to: PATHS.skillLibrary, label: '资料库' },
```

- [ ] **Step 4: Commit（仅当用户明确要求时）**

---

### Task 5: 验证

- [x] **Step 1: 单测**

```powershell
yarn vitest run src/apis/skills/__tests__
```

Expected: 全部 PASS。

- [x] **Step 2: lint**

```powershell
yarn lint
```

Expected: 与本改动相关无新增 error。

- [ ] **Step 3: 手测清单**

1. 打开 `/skill-library`，菜单可见「资料库」
2. 筛选名称 / 分类 / 启停；分页正常
3. 新建、编辑、删除、行内启停
4. 预览 Drawer 渲染 Markdown（含 frontmatter 示例）
5. 网络面板无 `/skills` 真实请求

- [x] **Step 4: 将 design 状态改为「已实现」并追加修订记录（实现完成后）**

---

## Spec coverage（自检）

| Spec 要求 | Task |
|-----------|------|
| 路由 `/skill-library` + 菜单 | Task 4 |
| 字段全集 + 固定分类枚举 | Task 1–3 |
| CRUD + Switch + Popconfirm + 预览 | Task 3 |
| 内存 mock API + PageResult | Task 2 |
| MarkdownPreview | Task 3 |
| 纯函数单测 | Task 1 |
| 非目标：无 request / 无 proxy / 无 Pro | 全 Task 遵守 |

---

## Execution

Plan 完成后由用户选择：

1. **Subagent-Driven**（推荐）— 每 Task 新子代理 + 审阅
2. **Inline Execution** — 本会话按 executing-plans 连续执行
