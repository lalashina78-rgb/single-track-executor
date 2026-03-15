import type {
  ContextType,
  ExecutorState,
  WorkspaceSettings,
} from '@/features/executor/types'

function inferContextType(date: string): ContextType {
  const day = new Date(`${date}T12:00:00`).getDay()
  return day === 0 || day === 6 ? 'weekend' : 'weekday'
}

export function createDefaultWorkspaceSettings(timestamp: string): WorkspaceSettings {
  return {
    hierarchyMode: 'three_level',
    labelPresetId: 'task_stage_item',
    taskLabel: '任务',
    stageLabel: '阶段目标',
    itemLabel: '执行事项',
    createdAt: timestamp,
    updatedAt: timestamp,
  }
}

export function createSeedState(): ExecutorState {
  const now = '2026-03-11T20:00:00+08:00'
  const currentTaskId = 'task-vibe-coding'
  const activeStageId = 'stage-focus-mvp'

  return {
    settings: createDefaultWorkspaceSettings(now),
    currentTaskId,
    tasks: [
      {
        id: currentTaskId,
        name: 'Vibe Coding',
        activeStageId,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'task-maintain-fitness',
        name: '运动',
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'task-maintain-japanese',
        name: '日语',
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'task-maintain-reading',
        name: '阅读',
        createdAt: now,
        updatedAt: now,
      },
    ],
    stages: [
      {
        id: activeStageId,
        taskId: currentTaskId,
        title: '把执行器做成能连续自用一周的 MVP 闭环',
        kind: 'user',
        active: true,
        order: 1,
        createdAt: now,
        updatedAt: now,
      },
    ],
    executionItems: [
      {
        id: 'item-1',
        taskId: currentTaskId,
        stageId: activeStageId,
        title: '重做 Dashboard 的信息层级与视觉主次',
        isNow: true,
        order: 1,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'item-2',
        taskId: currentTaskId,
        stageId: activeStageId,
        title: '接上进展记录弹层和默认预填逻辑',
        isNow: false,
        order: 2,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'item-3',
        taskId: currentTaskId,
        stageId: activeStageId,
        title: '把周统计改成自然周自动计算',
        isNow: false,
        order: 3,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'item-4',
        taskId: currentTaskId,
        stageId: activeStageId,
        title: '补上设置页里的下一步和继续维持任务管理',
        isNow: false,
        order: 4,
        createdAt: now,
        updatedAt: now,
      },
    ],
    progressLogs: [
      {
        id: 'log-1',
        taskId: currentTaskId,
        stageId: activeStageId,
        executionItemId: 'item-1',
        date: '2026-03-11',
        note: '把 PRD 里的旧动作命名统一收敛为“现在就做这件事情”',
        contextType: inferContextType('2026-03-11'),
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'log-2',
        taskId: currentTaskId,
        stageId: activeStageId,
        executionItemId: 'item-2',
        date: '2026-03-10',
        note: '补齐了进展记录表单和“现在就做这件事情”完成后的联动规则',
        contextType: inferContextType('2026-03-10'),
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'log-3',
        taskId: currentTaskId,
        stageId: activeStageId,
        date: '2026-03-08',
        note: '收敛了 Dashboard、设置页和周统计的 MVP 边界',
        contextType: inferContextType('2026-03-08'),
        createdAt: now,
        updatedAt: now,
      },
    ],
    maintainTouchLogs: [
      {
        id: 'maintain-touch-1',
        taskId: 'task-maintain-fitness',
        date: '2026-03-11',
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'maintain-touch-2',
        taskId: 'task-maintain-japanese',
        date: '2026-03-10',
        createdAt: now,
        updatedAt: now,
      },
    ],
  }
}
