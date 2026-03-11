# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 项目概述

单主线学习执行器 - 一个帮助保持单一主线学习目标专注的个人执行工具,旨在降低启动摩擦并跟踪推进进展。

**当前状态**: 规划/需求阶段 - 尚未开始代码实现。

**目标用户**: 单人使用,本地部署,MVP 阶段。

## 核心设计原则

1. **单主线原则**: 同一时间只能有一个活跃的主线目标
2. **低决策成本原则**: 最小化管理开销,最大化执行效率
3. **记录推进而非时长**: 跟踪具体推进内容而非学习时长
4. **周内优先原则**: 鼓励在工作日推进而非仅依赖周末
5. **非主线降级原则**: 非主线目标作为"维持项"存在,降低视觉权重
6. **MVP 边界克制原则**: 只解决当前核心问题,避免过度设计

## 数据模型

### Goal (目标)
```typescript
type GoalType = 'main' | 'maintain'

interface Goal {
  id: string
  name: string
  type: GoalType
  active: boolean          // 同一时间只能有一个 main 类型的目标为 active
  currentStage?: string    // 当前阶段目标
  createdAt: string
  updatedAt: string
}
```

### NextAction (下一步动作)
```typescript
interface NextAction {
  id: string
  goalId: string           // 仅关联主线目标
  title: string
  isDefault: boolean       // 只能有一个立即行动
  order: number
  createdAt: string
  updatedAt: string
}
```

### ProgressLog (推进记录)
```typescript
type ContextType = 'weekday' | 'weekend'

interface ProgressLog {
  id: string
  goalId: string
  date: string
  note: string             // 推进内容一句话描述
  contextType: ContextType
  remark?: string
  createdAt: string
  updatedAt: string
}
```

## 页面结构

### 1. 主页 (Dashboard)
主要界面,展示:
- 当前主线卡片 (最显眼位置)
- 当前阶段目标
- 立即行动 (高亮显示)
- 下一步动作列表 (3-5 条)
- 本周推进统计
- 最近推进记录 (最近 5 条)
- 维持项 (弱化展示)
- "记录本次推进"按钮

### 2. 推进记录页 (Progress Entry)
最小摩擦的记录表单:
- 日期 (默认今天)
- 目标 (自动填充当前主线)
- 推进内容 (必填,一句话)
- 场景类型 (weekday/weekend,自动判断)
- 备注 (可选)

### 3. 设置页 (Settings)
仅包含基础配置:
- 设置当前主线
- 编辑当前阶段目标
- 管理维持项
- 管理下一步动作 (3-5 条)
- 标记立即行动

## 周统计逻辑

计算当前自然周内:
- `totalCount`: 推进总次数
- `weekdayCount`: 工作日推进次数
- `weekendCount`: 周末推进次数

### 状态判断规则 (MVP 简单版本)
- **"本周主线推进正常"**: totalCount >= 3 且 weekdayCount >= weekendCount
- **"本周推进偏依赖周末"**: totalCount > 0 且 weekendCount > weekdayCount
- **"本周主线触达不足"**: totalCount < 3

## 开发阶段

### 阶段一: 主页静态骨架
用写死数据创建可运行的 Dashboard,验证信息层级。

**完成标志**:
- 页面能正常打开
- 六个核心模块都已经出现
- 信息层级基本合理
- 当前主线和立即行动足够突出

### 阶段二: 推进记录闭环
支持新增推进记录并在主页显示。

**完成标志**:
- 用户可提交一条推进记录
- 新记录能出现在最近记录列表中
- 表单流程顺畅,没有明显高摩擦点

### 阶段三: 周统计与状态判断
基于推进记录自动计算本周推进情况并给出状态判断。

**完成标志**:
- 新增记录后,统计会自动更新
- 周内/周末区分正确
- 页面能显示一个明确状态判断

### 阶段四: 主线设置与轻量拆解
支持维护当前主线、维持项和下一步动作。

**完成标志**:
- 用户可在设置页维护主线和维持项
- 用户可设置当前阶段目标
- 用户可维护 3-5 个下一步动作
- 用户可指定立即行动
- 主页能正确展示更新后的结果

### 阶段五: 本地持久化与收口
让主要数据在刷新后不丢失,并对 MVP 做范围收口。

**完成标志**:
- 刷新页面后数据仍在
- 主线、动作、维持项、记录都能被恢复
- 主页能正常反映当前状态
- 整个产品已经能连续使用,而不是只能演示

## 存储策略

**MVP 推荐方案**: localStorage 或 IndexedDB
- 单人使用,本地部署
- 开发快速
- 足够支撑 MVP 验证

**数据访问层** (推荐抽象):
```typescript
getGoals()
saveGoal()
getNextActions(goalId)
saveNextAction()
getProgressLogs()
saveProgressLog()
```

## 范围控制 - 明确不做

以下内容明确排除在 MVP 范围之外:

- 多级子任务、优先级、截止时间、重复任务、标签、任务依赖、看板流转
- 笔记系统、知识库、读书笔记、复盘整合
- 日历整合、时间块拖拽、排班
- 提醒与通知
- AI 智能规划、建议或复盘
- 多视图体系 (列表/看板/日历/统计)
- 多用户、多端、账户系统
- 任务时长跟踪、完成率

## 范围失控预警信号

出现以下任意两项时应立即暂停扩展:
1. 还没形成闭环就开始讨论长期架构
2. 还没能自用就开始加入更多视图
3. 还没解决启动摩擦就开始加入大量管理功能
4. 还没稳定记录推进就开始加 AI 能力
5. 还没完成当前阶段就不断跳去做更"好玩"的部分

## 成功标准

MVP 是否成功,不看功能数量,而看以下四项:
1. 尽快做出首个可用闭环
2. 能连续至少一周被真实使用
3. 能快速回答: "这周主线有没有真实推进?" 和 "推进主要发生在工作日还是周末?"
4. 没有把项目重新带回"大而全系统"路线

## 阶段切换规则

只有满足以下条件才建议进入下一阶段:
1. 当前阶段已有可运行结果
2. 当前阶段完成标志已满足
3. 当前阶段没有遗留会阻塞后续的关键问题
4. 没有因为焦躁而临时扩张需求

如果不满足以上条件,优先:
- 缩小当前阶段范围
- 绕开次要实现细节
- 保住当前闭环

而不是直接跳阶段。

## 语言说明

所有文档使用中文。实现时,代码(变量、函数、注释)使用英文,但用户界面文本(UI 标签、消息、状态文案)使用中文。
