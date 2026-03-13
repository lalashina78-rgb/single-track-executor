# 学习执行器 Web

## 说明

这是“单主线学习执行器”的前端项目,当前处于 MVP 原型阶段。

当前实现目标:
- 提供 Dashboard / Progress Entry / Settings 三个核心页面
- 支持主线、维持项、下一步动作和推进记录的本地管理
- 支持本周推进统计与状态判断
- 支持 seed data 初始化与重置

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
  周统计、本地存储、日期处理等基础逻辑

- `src/features/executor/logic.ts`
  可单独测试的业务规则,例如推进草稿生成、动作顺序归一化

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
- 立即行动选择规则
- 动作顺序归一化
- 动作移动规则

---

## 文档入口

如果你要理解整个项目,建议按这个顺序看:

1. 根目录 `AGENTS.md`
2. 根目录 `执行器MVPPRD.md`
3. 根目录 `IMPLEMENTATION.md`
4. 当前代码实现
