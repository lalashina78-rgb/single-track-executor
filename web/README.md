# 学习执行器 Web

## 说明

这是“单主线学习执行器”的前端项目,当前处于 MVP 原型阶段。

当前实现目标:
- 提供 Dashboard / Progress Entry / Settings 三个核心页面
- 支持当前核心任务、继续维持任务、阶段目标、执行事项和进展记录的本地管理
- 支持二层 / 三层结构模式切换与层级名称预设
- 支持本周进展统计与本周状态
- 支持 seed data 初始化与重置

术语说明:
- 产品文档和 UI 优先使用“当前核心任务 / 继续维持任务 / 阶段目标 / 执行事项 / 现在就做这件事情 / 进展记录 / 本周状态”
- 代码当前使用统一模型 `Task / Stage / ExecutionItem / ProgressLog / WorkspaceSettings`

---

## 常用命令

```bash
npm install
npm run dev
npm run build
npm test
```

---

## 当前目录结构

```text
src/
  App.tsx
  index.css
  components/ui/
  features/executor/
    seed.ts
    store.ts
    logic.ts
    types.ts
    useExecutorApp.ts
    components/
    pages/
tests/
  executor.test.mjs
```

---

## 关键文件说明

- `src/App.tsx`
  应用壳,负责页面装配和顶层视觉

- `src/features/executor/useExecutorApp.ts`
  应用级状态编排和业务动作入口

- `src/features/executor/store.ts`
  旧数据迁移、周统计、本地存储、日期处理等基础逻辑

- `src/features/executor/logic.ts`
  可单独测试的业务规则,例如进展草稿生成、阶段 / 执行事项顺序归一化

- `src/features/executor/seed.ts`
  seed data,用于初始化和重置演示状态

---

## 测试说明

当前采用最小测试方案:

- 使用 Node 内置 `node:test`
- 使用 Vite `ssrLoadModule` 加载项目模块
- 当前重点测试产品规则,而不是完整 UI 交互

测试覆盖重点:
- 周统计逻辑
- 工作日 / 周末判断
- 旧 `Goal / NextAction` 数据迁移到新模型
- “现在就做这件事情”选择规则
- 阶段 / 执行事项顺序归一化
- 执行事项拖动规则

---

## 文档入口

如果你要理解整个项目,建议按这个顺序看:

1. 根目录 `AGENTS.md`
2. 根目录 `执行器MVPPRD.md`
3. 根目录 `IMPLEMENTATION.md`
4. 当前代码实现
