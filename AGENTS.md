# AGENTS.md

This file provides guidance to Codex (Codex.ai/code) when working with code in this repository.

## 项目概述

单主线学习执行器是一个帮助围绕单一当前核心任务保持专注的个人执行工具,旨在降低启动摩擦并跟踪真实进展。

**当前状态**: 已进入可运行原型阶段,后续会持续迭代。

**目标用户**: 单人使用,本地部署,MVP 阶段。

## 文档使用原则

- 本文件只保留稳定规则,不记录容易频繁变化的页面布局和视觉细节
- 产品目标、边界、术语和核心交互以本文件与 `执行器MVPPRD.md` 为准
- 当前页面结构、组件拆分和视觉表现以代码实现为准,不要反向把临时实现细节写回这里

## 核心设计原则

1. **单核心任务原则**: 同一时间只能有一个活跃的当前核心任务
2. **低决策成本原则**: 最小化管理开销,最大化执行效率
3. **记录进展而非时长**: 跟踪具体进展内容而非学习时长
4. **周内优先原则**: 鼓励在工作日产生进展而非仅依赖周末
5. **非核心任务降级原则**: 非核心任务作为"继续维持任务"存在,降低视觉权重
6. **MVP 边界克制原则**: 只解决当前核心问题,避免过度设计

## 核心术语

- **当前核心任务**: 当前唯一需要承担增长责任的任务或目标
- **继续维持任务**: 可以继续存在,但不应与当前核心任务争夺注意力的任务
- **今日触达**: 对继续维持任务的一次轻量打点,只表示今天碰过它,不等于主线任务的真实进展记录
- **阶段目标**: 当前核心任务在这一阶段要拿到的可见结果
- **执行事项**: 为降低启动摩擦而提前写下的具体起步动作
- **现在就做这件事情**: 执行事项里当前唯一被高亮、默认先做的一条
- **进展记录**: 对一次真实进展的最小记录单位,只记录做了什么进展,不记录时长
- **本周状态**: 系统基于当前自然周统计结果给出的唯一状态结论
- **结构模式**: 全局层级模式。支持 `two_level` (任务 -> 执行事项) 和 `three_level` (任务 -> 阶段目标 -> 执行事项)

术语使用约定:
- 后续需求文档、项目背景和 AI 协作文档优先使用上述新术语
- 代码中的 `focus`、`maintain`、`isNow`、`ProgressLog` 等技术字段名不直接作为用户文案

## 数据模型

### WorkspaceSettings
```typescript
type HierarchyMode = 'two_level' | 'three_level'
type LabelPresetId =
  | 'task_stage_item'
  | 'project_milestone_next'
  | 'direction_module_practice'
  | 'custom'

interface WorkspaceSettings {
  hierarchyMode: HierarchyMode
  labelPresetId: LabelPresetId
  taskLabel: string
  stageLabel: string
  itemLabel: string
  createdAt: string
  updatedAt: string
}
```

约束:
- 结构模式为全局设置,不支持每个任务单独选择层级模式
- 术语名称支持预设 + 自定义,但底层数据模型保持统一

### Task
```typescript
interface Task {
  id: string
  name: string
  activeStageId?: string
  createdAt: string
  updatedAt: string
}
```

约束:
- 所有任务底层使用同一数据结构
- 系统通过根状态中的 `currentTaskId` 判定唯一当前核心任务
- 不等于 `currentTaskId` 的任务在交互层降级为“继续维持任务”

### ExecutorState
```typescript
interface ExecutorState {
  settings: WorkspaceSettings
  currentTaskId?: string
  tasks: Task[]
  stages: Stage[]
  executionItems: ExecutionItem[]
  progressLogs: ProgressLog[]
  maintainTouchLogs: MaintainTouchLog[]
}
```

约束:
- 同一时间只能有一个 `currentTaskId`
- 任意任务都可以保留自己的阶段目标与执行事项链条
- 只有 `currentTaskId` 对应任务参与首页主展示、默认进展绑定与本周状态统计

### Stage
```typescript
type StageKind = 'system' | 'user'

interface Stage {
  id: string
  taskId: string
  title: string
  kind: StageKind
  active: boolean
  order: number
  createdAt: string
  updatedAt: string
}
```

约束:
- `three_level` 模式下,用户可管理多个阶段目标,但同一任务下只能有一个当前阶段目标
- `two_level` 模式下,系统使用隐藏的 `system` 阶段承接执行事项,UI 不暴露阶段管理

### ExecutionItem
```typescript
interface ExecutionItem {
  id: string
  taskId: string
  stageId: string
  title: string
  plannedAt?: string
  isNow: boolean
  order: number
  createdAt: string
  updatedAt: string
}
```

约束:
- `isNow` 在产品语义中表示"现在就做这件事情"
- 同一阶段下只能有一个“现在就做这件事情”
- `plannedAt` 为非必填时间,仅作轻量计划提示,不升级为截止时间或提醒

### ProgressLog (进展记录)
```typescript
type ContextType = 'weekday' | 'weekend'

interface ProgressLog {
  id: string
  taskId: string
  stageId?: string
  executionItemId?: string
  date: string
  note: string
  contextType: ContextType
  remark?: string
  createdAt: string
  updatedAt: string
}
```

### MaintainTouchLog (继续维持任务今日触达)
```typescript
interface MaintainTouchLog {
  id: string
  taskId: string
  date: string
  createdAt: string
  updatedAt: string
}
```

约束:
- 只用于继续维持任务,不用于当前核心任务
- 同一继续维持任务同一天最多保留一条
- 不参与当前核心任务的本周状态与进展统计

## 稳定交互规则

### Dashboard
- 必须优先展示当前核心任务和“现在就做这件事情”
- `three_level` 模式下需同时展示阶段目标
- 继续维持任务必须弱化,不能与当前核心任务争夺视觉中心
- 继续维持任务可在首页直接点按记录“今日触达”,不展开为详细记录表单
- “今日触达”只提供轻反馈,不应伪装成主线进展记录
- 若当前没有任何执行事项,应明确提示用户前往设置页补充

### Progress Entry / 记录本次进展
- 进展内容必填,默认预填当前“现在就做这件事情”的标题,但允许修改
- `taskId` 在 UI 中完全隐藏,由系统静默绑定 `currentTaskId` 对应的当前核心任务
- `stageId` 与 `executionItemId` 在 UI 中不直接暴露为必填输入,由系统按当前链条静默绑定
- `contextType` 默认自动判断,但允许手动修改
- 可以编辑和删除进展记录
- 保存后应刷新最近进展记录、本周统计和执行事项列表状态

### “现在就做这件事情”联动
- 记录本次进展时可选择“当前这件事已完成”
- 若勾选完成,当前“现在就做这件事情”从执行事项列表中移除
- 当前项移除后,按 `order` 排序的下一条自动晋升为新的“现在就做这件事情”
- 若执行事项列表为空,主页应提示用户前往设置页补充新执行事项

### Settings
- 只承担基础配置,不扩展为复杂管理系统
- 支持结构模式配置、术语预设配置、当前核心任务管理、继续维持任务管理、执行事项管理
- `three_level` 模式下支持阶段目标管理
- 执行事项建议维持在 3-5 条
- 继续维持任务可一键提升为当前核心任务,原当前核心任务自动降级为继续维持任务

## 周统计逻辑

计算当前自然周内:
- `totalCount`: 进展总次数
- `weekdayCount`: 工作日进展次数
- `weekendCount`: 周末进展次数

本周状态规则:
- **正常**: `totalCount >= 3 && weekdayCount >= weekendCount`
- **偏依赖周末**: `totalCount > 0 && weekendCount > weekdayCount`
- **触达不足**: `totalCount < 3`

补充说明:
- 自然周按周一到周日计算
- 继续维持任务的“今日触达”不进入上述统计口径

## 存储策略

MVP 推荐方案: `localStorage`

补充说明:
- 前端开发用示例数据统一放在 seed data 文件中
- seed data 用于初始化本地状态和重置到可演示版本
- 不再维护与 seed data 并行的旧 mock 数据入口

## 范围控制

以下内容明确不做:
- 任意层级树结构、优先级、截止时间、重复任务、标签、任务依赖、看板流转
- 笔记系统、知识库、读书笔记、复盘整合
- 日历整合、时间块拖拽、排班
- 提醒与通知
- AI 智能规划、建议或复盘
- 多视图体系 (列表/看板/日历/统计)
- 多用户、多端、账户系统
- 任务时长跟踪、完成率

## 成功标准

MVP 是否成功,不看功能数量,而看以下四项:
1. 尽快做出首个可用闭环
2. 能连续至少一周被真实使用
3. 能快速回答: "这周当前核心任务有没有真实进展?" 和 "进展主要发生在工作日还是周末?"
4. 没有把项目重新带回"大而全系统"路线

## 语言说明

所有文档使用中文。实现时,代码(变量、函数、注释)使用英文,但用户界面文本(UI 标签、消息、状态文案)使用中文。

## 前端实现协作规则

### 组件复用优先级

- 在 `web/` 项目中进行 UI 开发、页面重构或样式调整时,必须先检查是否可复用现有组件,再决定是否新增结构
- 复用优先级固定为:
  1. `web/src/components/ui/`
  2. `web/src/features/executor/components/`
  3. 当前页面内已有的局部可提取片段
- 若现有组件已经覆盖语义和交互需求,优先通过 `className`、组合方式或少量扩展来适配,不要直接绕过组件改写为原生标签堆叠

### 新增组件的准入条件

- 只有在以下情况同时满足时,才允许新增组件:
  - 现有组件无法承载目标语义或交互
  - 通过轻量扩展现有组件会让接口明显变坏
  - 新结构预计会被复用,或能显著降低当前页面复杂度
- 若只是单次视觉微调,优先在现有组件调用处调整,不要为了局部样式差异新增一层抽象

### 与设计类 skill 协同时的约束

- 使用页面搭建、视觉增强、设计评审类 skill 时,仍然必须遵守本仓库的组件复用优先级,不能因为 skill 倾向生成新结构而跳过现有组件
- 对当前项目做迭代时,默认目标是“延续既有实现模式并在其上优化”,不是“重新发明一套页面骨架”
- 若需要创建全新组件,应先在回答或变更说明中明确: 为什么现有组件不适合

### 组件索引

- 当前可复用组件概览见 `web/COMPONENTS.md`
- 若新增了稳定复用组件,应同步更新该索引,保持后续协作时的可发现性
