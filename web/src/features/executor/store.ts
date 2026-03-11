import type {
  ContextType,
  ExecutorState,
  Goal,
  NextAction,
  ProgressLog,
} from '@/features/executor/types'
import { createSeedState } from '@/features/executor/seed'

export const EXECUTOR_STORAGE_KEY = 'single-track-executor-state-v1'

export interface WeeklyStats {
  totalCount: number
  weekdayCount: number
  weekendCount: number
  statusText: string
  statusVariant: 'success' | 'warning' | 'destructive'
}

export function loadExecutorState(): ExecutorState {
  if (typeof window === 'undefined') {
    return createSeedState()
  }

  const raw = window.localStorage.getItem(EXECUTOR_STORAGE_KEY)
  if (!raw) {
    return createSeedState()
  }

  try {
    return JSON.parse(raw) as ExecutorState
  } catch {
    return createSeedState()
  }
}

export function saveExecutorState(state: ExecutorState) {
  if (typeof window === 'undefined') {
    return
  }

  window.localStorage.setItem(EXECUTOR_STORAGE_KEY, JSON.stringify(state))
}

export function resetExecutorState() {
  if (typeof window === 'undefined') {
    return
  }

  window.localStorage.removeItem(EXECUTOR_STORAGE_KEY)
}

export function getActiveMainGoal(goals: Goal[]) {
  return goals.find((goal) => goal.type === 'main' && goal.active)
}

export function getMaintainGoals(goals: Goal[]) {
  return goals.filter((goal) => goal.type === 'maintain')
}

export function getActionsForGoal(nextActions: NextAction[], goalId?: string) {
  if (!goalId) {
    return []
  }

  return nextActions
    .filter((action) => action.goalId === goalId)
    .sort((left, right) => left.order - right.order)
}

export function getImmediateAction(nextActions: NextAction[], goalId?: string) {
  const actions = getActionsForGoal(nextActions, goalId)
  return actions.find((action) => action.isDefault) ?? actions[0]
}

export function inferContextType(date: string): ContextType {
  const day = new Date(`${date}T12:00:00`).getDay()
  return day === 0 || day === 6 ? 'weekend' : 'weekday'
}

function getWeekStart(date: Date) {
  const normalized = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  const day = normalized.getDay()
  const diff = day === 0 ? -6 : 1 - day
  normalized.setDate(normalized.getDate() + diff)
  normalized.setHours(0, 0, 0, 0)
  return normalized
}

function getWeekEnd(date: Date) {
  const weekStart = getWeekStart(date)
  const weekEnd = new Date(weekStart)
  weekEnd.setDate(weekStart.getDate() + 6)
  weekEnd.setHours(23, 59, 59, 999)
  return weekEnd
}

export function getWeeklyStats(progressLogs: ProgressLog[]): WeeklyStats {
  const today = new Date()
  const weekStart = getWeekStart(today)
  const weekEnd = getWeekEnd(today)

  const currentWeekLogs = progressLogs.filter((log) => {
    const date = new Date(`${log.date}T12:00:00`)
    return date >= weekStart && date <= weekEnd
  })

  const weekdayCount = currentWeekLogs.filter(
    (log) => log.contextType === 'weekday'
  ).length
  const weekendCount = currentWeekLogs.filter(
    (log) => log.contextType === 'weekend'
  ).length
  const totalCount = currentWeekLogs.length

  if (totalCount >= 3 && weekdayCount >= weekendCount) {
    return {
      totalCount,
      weekdayCount,
      weekendCount,
      statusText: '本周主线推进正常',
      statusVariant: 'success',
    }
  }

  if (totalCount > 0 && weekendCount > weekdayCount) {
    return {
      totalCount,
      weekdayCount,
      weekendCount,
      statusText: '本周推进偏依赖周末',
      statusVariant: 'warning',
    }
  }

  return {
    totalCount,
    weekdayCount,
    weekendCount,
    statusText: '本周主线触达不足',
    statusVariant: 'destructive',
  }
}

export function formatDateLabel(date: string) {
  const parsed = new Date(`${date}T12:00:00`)
  return new Intl.DateTimeFormat('zh-CN', {
    month: 'numeric',
    day: 'numeric',
    weekday: 'short',
  }).format(parsed)
}

export function sortLogsDescending(progressLogs: ProgressLog[]) {
  return [...progressLogs].sort((left, right) => right.date.localeCompare(left.date))
}

export function createId(prefix: string) {
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`
}
