# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 读取顺序

进入仓库后,优先按以下顺序建立上下文:

1. `AGENTS.md`
2. `执行器MVPPRD.md`
3. `IMPLEMENTATION.md`
4. 当前代码实现

不要优先参考 `archive/` 中的历史文档。

---

## 当前项目状态

- 项目已进入可运行原型阶段
- 当前前端位于 `web/`
- 已有三页面 MVP 原型:
  - Dashboard
  - Progress Entry
  - Settings
- 已接入本地存储、seed data、进展记录增删改和“现在就做这件事情”联动

---

## 文档分工

- `AGENTS.md`
  只保留稳定协作规则、术语、核心约束和边界

- `执行器MVPPRD.md`
  只保留产品级需求、范围、用户故事、验收标准

- `IMPLEMENTATION.md`
  记录当前实现组织方式、状态流和目录职责

- `CHANGELOG.md`
  记录每轮实际变更

说明:
- 不要把当前页面布局、组件拆分和临时实现细节写回 PRD
- 不要让多个文档重复维护同一条规则

---

## 协作约束

- 单核心任务是最高优先级规则
- 用户和文档优先使用“当前核心任务 / 继续维持任务 / 阶段目标 / 执行事项 / 现在就做这件事情 / 进展记录 / 本周状态”这套术语
- 当前实现已切换到 `Task / Stage / ExecutionItem / ProgressLog / WorkspaceSettings` 统一模型
- `isNow` 在产品语义中表示“现在就做这件事情”
- 进展记录只记录进展内容,不记录时长
- `taskId` / `stageId` / `executionItemId` 在记录本次进展 UI 中隐藏,由系统按当前链条静默绑定
- 二层模式通过隐藏系统阶段投影到统一三层模型,不维护两套状态结构
- 当前自然周按周一到周日计算
- 前端开发示例数据统一使用 seed data

---

## 不要参考为当前依据的文件

以下文件已归档,仅供历史回溯,不应作为当前默认依据:

- `archive/单主线学习执行器_mvp需求说明.md`
- `archive/单主线学习执行器_mvp工程化说明.md`
- `archive/单主线学习执行器_mvp阶段开发任务单.md`

---

## 当前建议工作方式

- 变更产品规则时,同步更新 `AGENTS.md` 和 `执行器MVPPRD.md`
- 变更实现结构时,同步更新 `IMPLEMENTATION.md`
- 完成一轮有效改动后,更新 `CHANGELOG.md`
- 如果只是视觉或组件细节变化,通常只需要改代码
