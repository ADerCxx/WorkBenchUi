# 质量门禁与提交流程

> 面向 WorkBench 的机器门禁说明。目标：不管代码是人写的还是 AI 写的，
> 不合格的代码**进不了 main**。
> 最后更新：2026-09-18

---

## 一、三层防线总览

| 层级 | 叫什么 | 跑在哪 | 触发时机 | 能跳过吗 | 拦住的后果 |
|:---:|---|---|---|:---:|---|
| 0 | AI 自觉（规则 + 落盘格式化） | 本机（编辑器内） | AI 写完文件那一刻 | 能（忘了就没了） | 无 |
| 1 | husky + lint-staged + commitlint | 本机 | `git commit` 那一刻 | **能**（`--no-verify`） | commit 失败，代码留在本地 |
| 2 | GitHub Actions CI | **GitHub 云端** | `git push` / 开 PR 那一刻 | **不能** | PR 打红 ❌ |

**一句话理解三层的关系：**

- 第 0 层是"**帮 AI 把代码写对**"——靠提醒和自动格式化；
- 第 1 层是"**提交时把门**"——只查你这次改动的文件，快，但能被 `--no-verify` 绕过；
- 第 2 层是"**推上去之后兜底**"——全仓扫描、跑在别人的服务器上，绕不过去。

> ⚠️ 第 1 层和第 2 层查的**范围不一样**，这是 CI 经常"本地没报错、推上去才红"的根本原因。
> 详见 [第五节 · 已踩过的坑](#五已踩过的坑按时间线)。

---

## 二、你日常会遇到什么

### 2.1 每次 `git commit`

```
git commit -m "feat: 新增面板"
   ↓
① lint-staged：只对你 git add 进去的那几个文件
     - eslint --fix（能自动修的先修掉）
     - prettier --write（格式化后自动重新 add）
   ↓
② commitlint：检查提交说明格式
     - 必须带前缀：feat: / fix: / refactor: / chore: / docs: / style: / test:
     - 不合格 → commit 直接失败
```

**合法前缀**（commitlint 配置在 `commitlint.config.mjs`）：

| 前缀 | 用途 |
|---|---|
| `feat:` | 新功能 |
| `fix:` | 修 bug |
| `refactor:` | 重构（非新功能、非修 bug） |
| `style:` | 纯格式改动（不改逻辑） |
| `test:` | 测试相关 |
| `docs:` | 文档 |
| `chore:` | 构建/依赖/配置 |

### 2.2 每次 `git push`

CI 自动在云端跑 6 步（见下节），任何一步失败，后面全部不执行，任务标红。

---

## 三、CI 流水线详解（`.github/workflows/ci.yml`）

| # | 步骤 | 命令 | 查什么 |
|:--:|---|---|---|
| 1 | Install | `yarn install --frozen-lockfile` | lock 文件与 package.json 是否一致 |
| 2 | Lint | `yarn lint`（`eslint .`） | 代码规范、**全仓扫描** |
| 3 | Format check | `yarn format:check`（`prettier --check .`） | 排版、**全仓扫描** |
| 4 | Test | `yarn test`（`vitest run`） | 单元测试 |
| 5 | Build | `yarn build`（`tsc -b && vite build`） | 类型检查 + 打包 |

**顺序设计**：快的、易失败的放前面（lint / format），慢的放后面（test / build），
这样失败能尽早暴露，少等几分钟。

### 关于 `Install` 这一步的两个隐形雷

1. **`--frozen-lockfile`**：要求 `yarn.lock` 和 `package.json` 完全对得上，
   对不上就**直接失败**。所以 **`package.json` 和 `yarn.lock` 必须一起提交**。
2. **Node 版本**：由 `ci.yml` 里的 `node-version` 决定（当前 `'22'`），
   **和你本机装的是几版本毫无关系**——GitHub 上不需要、也没有地方去设置它。

---

## 四、CI 红了怎么办

### 4.1 先纠正一个直觉：CI 红 ≠ 代码没上去

**push 成功的那一刻，代码就已经落到远程 main 了。CI 失败不会自动回滚任何东西。**

| 推送方式 | CI 红了会怎样 |
|---|---|
| **直接 push 到 main**（当前模式） | 代码**已经生效**，红叉只是个标记，不阻止任何事 |
| 走 PR + 开了分支保护 | 红叉 = **不允许合并**，坏代码根本进不了 main |

### 4.2 标准处理：按严重程度选

| 情况 | 做法 | 风险 |
|---|---|:---:|
| **小问题**（lint 报错、格式不对、版本号错）← 绝大多数 | **修好 → 新提一个 `fix:` 提交 → 正常 push** | 🟢 低 |
| 提交内容本身不该上（误传密钥、大文件、半成品） | `git revert <sha>` 生成一个"反做"提交 | 🟡 中 |
| 想让历史里根本不留痕迹 | `git commit --amend` 后 force-push | 🔴 高（改写远程历史） |

> **经验法则：能往前修，就别往回退。**
> 回退（force push）只在"我不想让这段出现在历史里"时才用，且**只适合单人项目**。

### 4.3 排查套路（三步）

```
① 打开 GitHub → Actions → 点红的那次 → 看是哪一步红的
② 本地跑同款命令复现（见下节一键自检）
③ 修 → 提交 → 推送 → CI 自动重跑
```

---

## 五、已踩过的坑（按时间线）

| 日期 | 现象（CI 红在哪步） | 根因 | 解法 |
|---|---|---|---|
| 09-17 | **Install**：提示需要 Node 22，CI 上是 20 | `ci.yml` 里 `node-version: '20'` 写死了；CI 用哪版 Node **只看这个文件**，与本机无关 | 改成 `'22'` |
| 09-18 | **Lint**：`.cursor/hooks/format-after-edit.mjs#L137 'process' is not defined` | `eslint .` **全仓扫描**，`.cursor/` 没在 `ignores` 里；而配置对所有 js/mjs/ts 施加 `globals.browser`，Node 脚本里的 `process` 被判未定义 | `eslint.config.mjs` 的 `ignores` 加 `'**/.cursor/**'` |
| 09-18 | **Format check**：34 个文件不合规 | Windows `core.autocrlf=true` → 工作区文件是 **CRLF**，而 Prettier 默认 `endOfLine: 'lf'` → 大面积误报 | `.prettierrc.cjs` 加 `endOfLine: 'auto'`（34 → 8），剩余 8 个是真实格式问题，`prettier --write` 修掉 |

### 为什么"本地没报错，CI 才红"——这条最值钱

| 检查 | 本地（husky / lint-staged） | CI |
|---|---|---|
| 扫描范围 | **只查本次 `git add` 的文件** | **全仓** |
| 后果 | 历史遗留的问题文件，只要这次没改，本地永远查不到 | 一推上去全被揪出来 |

所以：**本地钩子守住"你改动的文件"，CI 守住"整个仓库"。** 两层缺一不可。

---

## 六、push 前的一键自检（强烈建议养成习惯）

把 CI 的 6 步在本地先跑一遍，5 分钟内能发现 90% 的问题，省掉"推上去红了再改"的往返：

```bash
cd "D:/myComponent/WorkBench"

npx eslint .          # 步骤 2：要 0 error（warning 不阻塞）
npx prettier --check . # 步骤 3：要 All matched files use Prettier code style!
npx vitest run        # 步骤 4：全部 passed
npx tsc -b            # 步骤 5：类型检查
```

一键全跑（任一失败即中断）：

```bash
npx eslint . && npx prettier --check . && npx vitest run && npx tsc -b && echo "✅ 本地自检全过，可 push"
```

> `prettier --check` 报了文件不用怕，直接 `npx prettier --write .` 自动修（只改排版，不改逻辑）。

---

## 七、可选加固：给 main 上分支保护

**当前 CI 是"体检报告"不是"安检门"**——直接 push 到 main 时，红了也会生效。
要让它变成真正的门禁，需要开分支保护（GitHub 网页操作，约 1 分钟）：

```
仓库 → Settings → Branches → Add branch ruleset
  Branch name pattern: main
  ✅ Require a pull request before merging
  ✅ Require status checks to pass → 勾选 quality
  ✅ Require branches to be up to date before merging
```

### 开了之后的日常流程（变了，要有心理准备）

```bash
# ❶ 开分支开发（不能直推 main 了）
git checkout -b feat/xxx

# ❷ 正常提交（husky 门禁照旧生效）
git add . && git commit -m "feat: xxx"

# ❸ 推分支、开 PR
git push -u origin feat/xxx
# → GitHub 网页开 PR → CI 自动跑

# ❹ CI 全绿 → 合并 → 删分支
```

| | 直推 main（现在） | 分支 + PR（加固后） |
|---|---|---|
| 坏代码能进 main 吗 | **能**（红了也会生效） | **不能**（红叉不让合并） |
| 操作成本 | 一条 `git push` | 多一次开分支 + 网页合并 |
| 适合 | 单人快速迭代 | 有协作 / 想要硬保证 |

> 这跟你"本地开发 → 自己 review → 再合并 main"的习惯是一致的，只是把 review 的卡点交给了机器。

---

## 八、速查表

| 我想…… | 命令 / 位置 |
|---|---|
| 看 CI 跑得怎么样 | GitHub → **Actions** 标签页 |
| 看某次为什么红 | Actions → 点那次 → 点 `quality` → 展开失败的步骤 |
| 本地复现 CI | `npx eslint . && npx prettier --check . && npx vitest run && npx tsc -b` |
| 一键修格式 | `npx prettier --write .` |
| 临时跳过本地钩子（不推荐） | `git commit --no-verify -m "..."` |
| 改 CI 跑的 Node 版本 | `.github/workflows/ci.yml` → `node-version` |
| 改提交信息规则 | `commitlint.config.mjs` |
| 改"提交时查哪些文件" | `lint-staged.config.mjs` |
| 改格式规则 / 忽略文件 | `.prettierrc.cjs` / `.prettierignore` |
| 改代码规范 / 忽略目录 | `eslint.config.mjs`（`ignores` 数组） |

---

## 九、相关文件清单

```
.husky/pre-commit              # 提交前 → lint-staged
.husky/commit-msg              # 提交前 → commitlint
lint-staged.config.mjs         # 对哪些文件跑哪些检查
commitlint.config.mjs          # 提交信息前缀规则
.github/workflows/ci.yml       # 云端 CI（第 2 层）
.prettierrc.cjs                # 排版规则（含 endOfLine: auto）
.prettierignore                # 排版忽略（.agents/ 等）
eslint.config.mjs              # 代码规范 + ignores
.cursor/hooks/format-after-edit.mjs  # 第 0 层：AI 落盘前格式化
```
