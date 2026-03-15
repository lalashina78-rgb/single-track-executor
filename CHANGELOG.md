# CHANGELOG.md

## 文档目的

本文档用于记录每一轮实际变更,帮助后续快速回答:
- 这次改了什么
- 删除了什么
- 哪些文档已经同步

它不承担需求定义功能。

---

## 2026-03-15

### 主线切换模型统一

- `Task` 去掉 `role / active`,根状态改为使用 `currentTaskId` 指向唯一当前核心任务
- 任意任务都可以保留自己的阶段目标与执行事项链条,切换当前主线时不再依赖不同任务类型的数据资格
- 设置页新增“设为当前主线”,切换后原主线自动降为继续维持任务
- 若被切换为当前主线的任务尚无阶段,系统会自动补一个默认阶段承接后续配置

### 继续维持任务轻触达

- 新增 `MaintainTouchLog`,用于记录继续维持任务的“今日触达”
- 首页继续维持任务区改为可直接点按记录或取消“今日触达”
- 每个继续维持任务同一天最多保留一条轻触达记录
- 首页展示继续维持任务本周触达天数与最近一次触达提示

### 主线统计边界收紧

- 继续维持任务的“今日触达”不进入主线 `ProgressLog`
- 本周状态、本周统计、最近进展与累计进展仍只围绕当前核心任务
- 保持“主线看真实进展,支线看是否不断线”的边界

### 文档同步

- 同步更新 `AGENTS.md`
- 同步更新 `执行器MVPPRD.md`
- 同步更新 `IMPLEMENTATION.md`

## 2026-03-14

### 层级模型实现落地

- 前端实现正式切换到统一三层数据模型: `WorkspaceSettings / Task / Stage / ExecutionItem / ProgressLog`
- 新增全局结构模式切换,支持 `two_level` 与 `three_level`
- 新增层级术语预设与自定义,并接入设置页
- 执行事项支持非必填 `plannedAt` 时间字段
- 进展记录改为静默绑定 `taskId / stageId / executionItemId`
- 旧 `Goal / NextAction` 本地数据会在读取时自动迁移到新模型

### 页面与交互同步

- 重写 `ProgressEntryDialog`,使其适配任务 / 阶段 / 执行事项链条
- 重写 `SettingsPage`,补齐结构模式、层级名称、阶段目标与执行事项管理
- Dashboard、进展记录页和应用壳已全部切到新层级模型
- “现在就做这件事情”完成后,当前执行事项会移除并自动晋升下一条

### 测试与文档同步

- 重写 `web/tests/executor.test.mjs`,覆盖新模型下的迁移、周统计与执行事项规则
- `npm run build` 通过
- `npm test` 通过
- 同步更新 `AGENTS.md`、`执行器MVPPRD.md`、`IMPLEMENTATION.md`
- 补充同步 `CLAUDE.md` 与 `web/README.md`,使项目概况文档与当前实现保持一致

### 结构升级草案

- 新增 `层级模式升级草案.md`
- 收敛下一阶段的推荐结构: 全局二层 / 三层模式切换 + 层级名称可配置
- 明确内部优先统一为 `Task / Stage / ExecutionItem / ProgressLog / WorkspaceSettings` 一套模型
- 明确该方案暂属于设计草案,尚未直接写回 `执行器MVPPRD.md` 和 `AGENTS.md`

### 最终数据模型定义

- 新增 `层级模式最终数据模型定义.md`
- 明确五个核心实体: `WorkspaceSettings / Task / Stage / ExecutionItem / ProgressLog`
- 明确二层模式通过“隐藏系统阶段”投影到统一三层模型
- 明确 `plannedAt` 为执行事项的非必填时间字段,但不升级为截止时间或提醒逻辑

### 术语同步

- 同步更新 `AGENTS.md`、`执行器MVPPRD.md`、`CLAUDE.md`、`web/README.md`
- 产品术语切换为“当前核心任务 / 继续维持任务 / 下一步 / 现在就做这件事情 / 进展记录 / 本周状态”
- 明确代码中的 `main`、`maintain`、`isDefault`、`ProgressLog` 暂继续作为技术字段名保留
- 在 `IMPLEMENTATION.md` 中补充术语映射说明,避免实现文档与产品文档口径冲突

## 2026-03-13

### 首页收敛

- 移除首页页头摘要卡和主标题下说明文,收紧为更轻的页头结构
- 首页导航文案从“记录推进”调整为“推进记录”
- 首页左侧主区域改为“当前主线 + 本周累计 + 立即行动 + 后续动作”
- 首页右侧辅助区域改为“维持项 + 累计推进 + 最近推进”
- 维持项、累计推进、最近推进三张卡的标题统一为“图标 + 文字”样式

### 统计口径

- 左侧小统计卡改为展示当前自然周累计
- 右侧统计卡改为展示当前 active 主线的历史累计推进拆分
- 新增累计推进总数、工作日次数、周末次数的派生统计

### 测试与文档

- 为累计拆分统计补充测试
- 同步更新 `IMPLEMENTATION.md`

## 2026-03-12

### 文档体系收口

- 重写 `AGENTS.md`,只保留稳定协作规则
- 重写 `执行器MVPPRD.md`,去掉容易过时的页面实现细节
- 新增 `IMPLEMENTATION.md`,用于记录当前实现组织方式
- 新增 `CHANGELOG.md`,用于记录后续版本变更

### 前端实现

- 完成新的三页面 MVP 原型:
  - Dashboard
  - Progress Entry
  - Settings
- 引入本地存储读写
- 支持推进记录新增、编辑、删除
- 支持立即行动默认预填和完成后自动晋升下一条动作
- 支持 seed data 初始化与重置

### 代码结构

- 新建 `features/executor/` 作为产品核心实现目录
- 拆出页面组件:
  - `DashboardPage.tsx`
  - `ProgressPage.tsx`
  - `SettingsPage.tsx`
- 拆出共享组件:
  - `form.tsx`
  - `EmptyHint.tsx`
  - `StatBar.tsx`
- 抽出 `useExecutorApp.ts`,把 `App.tsx` 中的状态编排和业务动作移入 hook
- 新增 `logic.ts`,把 hook 中可测试的纯规则继续下沉
- 删除旧的 `web/src/mock/data.ts`

### 测试

- 新增 `npm test` 脚本
- 新增 `web/tests/executor.test.mjs`
- 引入最小测试方案:
  - 使用 Node 内置 `node:test`
  - 使用 Vite `ssrLoadModule` 加载项目模块
- 覆盖 `store.ts` 与 `logic.ts` 中的核心产品规则

### 待后续考虑

- 是否继续把 `useExecutorApp.ts` 中的业务动作拆成更小的 domain hooks
- 是否为正式页面切换引入路由
