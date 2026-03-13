# CHANGELOG.md

## 文档目的

本文档用于记录每一轮实际变更,帮助后续快速回答:
- 这次改了什么
- 删除了什么
- 哪些文档已经同步

它不承担需求定义功能。

---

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
