import type { ExecutorState, ContextType } from '@/features/executor/types'

function inferContextType(date: string): ContextType {
  const day = new Date(`${date}T12:00:00`).getDay()
  return day === 0 || day === 6 ? 'weekend' : 'weekday'
}

export function createSeedState(): ExecutorState {
  const now = '2026-03-11T20:00:00+08:00'

  return {
    goals: [
      {
        id: 'goal-main-vibe-coding',
        name: 'Vibe Coding',
        type: 'main',
        active: true,
        currentStage: '把执行器做成能连续自用一周的 MVP 闭环',
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'goal-maintain-fitness',
        name: '运动',
        type: 'maintain',
        active: false,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'goal-maintain-japanese',
        name: '日语',
        type: 'maintain',
        active: false,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'goal-maintain-reading',
        name: '阅读',
        type: 'maintain',
        active: false,
        createdAt: now,
        updatedAt: now,
      },
    ],
    nextActions: [
      {
        id: 'action-1',
        goalId: 'goal-main-vibe-coding',
        title: '重做 Dashboard 的信息层级与视觉主次',
        isDefault: true,
        order: 1,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'action-2',
        goalId: 'goal-main-vibe-coding',
        title: '接上推进记录弹层和默认预填逻辑',
        isDefault: false,
        order: 2,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'action-3',
        goalId: 'goal-main-vibe-coding',
        title: '把周统计改成自然周自动计算',
        isDefault: false,
        order: 3,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'action-4',
        goalId: 'goal-main-vibe-coding',
        title: '补上设置页里的动作与维持项管理',
        isDefault: false,
        order: 4,
        createdAt: now,
        updatedAt: now,
      },
    ],
    progressLogs: [
      {
        id: 'log-1',
        goalId: 'goal-main-vibe-coding',
        date: '2026-03-11',
        note: '把 PRD 里的“默认动作”统一收敛为“立即行动”',
        contextType: inferContextType('2026-03-11'),
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'log-2',
        goalId: 'goal-main-vibe-coding',
        date: '2026-03-10',
        note: '补齐了推进记录表单和立即行动完成后的联动规则',
        contextType: inferContextType('2026-03-10'),
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'log-3',
        goalId: 'goal-main-vibe-coding',
        date: '2026-03-08',
        note: '收敛了 Dashboard、设置页和周统计的 MVP 边界',
        contextType: inferContextType('2026-03-08'),
        createdAt: now,
        updatedAt: now,
      },
    ],
  }
}
