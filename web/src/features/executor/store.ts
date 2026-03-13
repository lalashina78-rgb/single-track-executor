import type {
  ContextType,
  ExecutorState,
  Goal,
  NextAction,
  ProgressLog,
} from '@/features/executor/types'
import { createSeedState } from '@/features/executor/seed'

export const EXECUTOR_STORAGE_KEY = 'single-track-executor-state'
export const EXECUTOR_STORAGE_VERSION = 2

const LEGACY_EXECUTOR_STORAGE_KEYS = ['single-track-executor-state-v1'] as const

interface ExecutorStateLike {
  goals: unknown[]
  nextActions: unknown[]
  progressLogs: unknown[]
}

interface PersistedExecutorState {
  version: number
  state: ExecutorStateLike
}

export interface WeeklyStats {
  totalCount: number
  weekdayCount: number
  weekendCount: number
  statusText: string
  statusVariant: 'success' | 'warning' | 'destructive'
}

export interface ProgressBreakdownStats {
  totalCount: number
  weekdayCount: number
  weekendCount: number
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function readString(value: unknown) {
  return typeof value === 'string' ? value : undefined
}

function readBoolean(value: unknown) {
  return typeof value === 'boolean' ? value : undefined
}

function readNumber(value: unknown) {
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined
}

function getCurrentDateString() {
  const now = new Date()
  const year = now.getFullYear()
  const month = `${now.getMonth() + 1}`.padStart(2, '0')
  const day = `${now.getDate()}`.padStart(2, '0')
  return `${year}-${month}-${day}`
}

function ensureUniqueId(candidate: string, used: Set<string>, fallbackPrefix: string) {
  const baseId = candidate.trim() || fallbackPrefix
  let nextId = baseId
  let suffix = 1

  while (used.has(nextId)) {
    nextId = `${baseId}-${suffix}`
    suffix += 1
  }

  used.add(nextId)
  return nextId
}

function asExecutorStateLike(value: unknown): ExecutorStateLike | null {
  if (!isRecord(value)) {
    return null
  }

  const { goals, nextActions, progressLogs } = value
  if (!Array.isArray(goals) || !Array.isArray(nextActions) || !Array.isArray(progressLogs)) {
    return null
  }

  return { goals, nextActions, progressLogs }
}

function isPersistedExecutorState(value: unknown): value is PersistedExecutorState {
  if (!isRecord(value) || typeof value.version !== 'number') {
    return false
  }

  return asExecutorStateLike(value.state) !== null
}

function sanitizeGoals(rawGoals: unknown[], timestamp: string) {
  const usedGoalIds = new Set<string>()
  let goals = rawGoals.flatMap((goal, index): Goal[] => {
    if (!isRecord(goal)) {
      return []
    }

    const type = goal.type
    if (type !== 'main' && type !== 'maintain') {
      return []
    }

    const id = ensureUniqueId(
      readString(goal.id) ?? '',
      usedGoalIds,
      `goal-${index + 1}`,
    )

    const nextGoal: Goal = {
      id,
      name: readString(goal.name)?.trim() || '未命名目标',
      type,
      active: type === 'main' ? readBoolean(goal.active) === true : false,
      createdAt: readString(goal.createdAt) ?? timestamp,
      updatedAt: readString(goal.updatedAt) ?? timestamp,
    }

    if (typeof goal.currentStage === 'string') {
      nextGoal.currentStage = goal.currentStage
    }

    return [nextGoal]
  })

  const mainGoals = goals.filter((goal) => goal.type === 'main')
  if (mainGoals.length > 0) {
    const activeMainId = mainGoals.find((goal) => goal.active)?.id ?? mainGoals[0].id
    goals = goals.map((goal) =>
      goal.type === 'main' ? { ...goal, active: goal.id === activeMainId } : goal,
    )
  }

  return goals
}

function sanitizeNextActions(
  rawNextActions: unknown[],
  goals: Goal[],
  timestamp: string,
) {
  const mainGoalIds = new Set(
    goals.filter((goal) => goal.type === 'main').map((goal) => goal.id),
  )
  const usedActionIds = new Set<string>()
  const groupedActions = new Map<string, NextAction[]>()

  rawNextActions.forEach((action, index) => {
    if (!isRecord(action)) {
      return
    }

    const goalId = readString(action.goalId)
    if (!goalId || !mainGoalIds.has(goalId)) {
      return
    }

    const normalizedAction: NextAction = {
      id: ensureUniqueId(
        readString(action.id) ?? '',
        usedActionIds,
        `action-${index + 1}`,
      ),
      goalId,
      title: readString(action.title)?.trim() || '未命名动作',
      isDefault: readBoolean(action.isDefault) === true,
      order: readNumber(action.order) ?? index + 1,
      createdAt: readString(action.createdAt) ?? timestamp,
      updatedAt: readString(action.updatedAt) ?? timestamp,
    }

    const currentGroup = groupedActions.get(goalId) ?? []
    currentGroup.push(normalizedAction)
    groupedActions.set(goalId, currentGroup)
  })

  const normalizedActions: NextAction[] = []
  goals
    .filter((goal) => goal.type === 'main')
    .forEach((goal) => {
      const goalActions = (groupedActions.get(goal.id) ?? []).sort(
        (left, right) => left.order - right.order,
      )
      const defaultActionId =
        goalActions.find((action) => action.isDefault)?.id ?? goalActions[0]?.id

      normalizedActions.push(
        ...goalActions.map((action, index) => ({
          ...action,
          order: index + 1,
          isDefault: action.id === defaultActionId,
        })),
      )
    })

  return normalizedActions
}

function sanitizeProgressLogs(
  rawProgressLogs: unknown[],
  goals: Goal[],
  timestamp: string,
) {
  const mainGoalIds = new Set(
    goals.filter((goal) => goal.type === 'main').map((goal) => goal.id),
  )
  const usedLogIds = new Set<string>()
  const fallbackDate = getCurrentDateString()

  return rawProgressLogs.flatMap((log, index): ProgressLog[] => {
    if (!isRecord(log)) {
      return []
    }

    const goalId = readString(log.goalId)
    if (!goalId || !mainGoalIds.has(goalId)) {
      return []
    }

    const date = readString(log.date)?.trim() || fallbackDate
    const contextTypeRaw = readString(log.contextType)
    const contextType =
      contextTypeRaw === 'weekday' || contextTypeRaw === 'weekend'
        ? contextTypeRaw
        : inferContextType(date)

    const remark = readString(log.remark)

    return [
      {
        id: ensureUniqueId(readString(log.id) ?? '', usedLogIds, `log-${index + 1}`),
        goalId,
        date,
        note: readString(log.note)?.trim() || '未填写推进内容',
        contextType,
        remark,
        createdAt: readString(log.createdAt) ?? timestamp,
        updatedAt: readString(log.updatedAt) ?? timestamp,
      },
    ]
  })
}

function sanitizeExecutorState(stateLike: ExecutorStateLike): ExecutorState {
  const timestamp = new Date().toISOString()
  const goals = sanitizeGoals(stateLike.goals, timestamp)
  const nextActions = sanitizeNextActions(stateLike.nextActions, goals, timestamp)
  const progressLogs = sanitizeProgressLogs(stateLike.progressLogs, goals, timestamp)

  return {
    goals,
    nextActions,
    progressLogs,
  }
}

interface MigrationResult {
  state: ExecutorState
  didMigrate: boolean
}

function migrateParsedState(parsed: unknown): MigrationResult | null {
  if (isPersistedExecutorState(parsed)) {
    return {
      state: sanitizeExecutorState(parsed.state),
      didMigrate: parsed.version !== EXECUTOR_STORAGE_VERSION,
    }
  }

  const legacyState = asExecutorStateLike(parsed)
  if (!legacyState) {
    return null
  }

  return {
    state: sanitizeExecutorState(legacyState),
    didMigrate: true,
  }
}

export function migrateExecutorState(payload: unknown): ExecutorState | null {
  return migrateParsedState(payload)?.state ?? null
}

function toPersistedState(state: ExecutorState) {
  return {
    version: EXECUTOR_STORAGE_VERSION,
    state,
  }
}

export function loadExecutorState(): ExecutorState {
  if (typeof window === 'undefined') {
    return createSeedState()
  }

  const primaryRaw = window.localStorage.getItem(EXECUTOR_STORAGE_KEY)
  const legacyRaw =
    primaryRaw ??
    LEGACY_EXECUTOR_STORAGE_KEYS.map((key) => window.localStorage.getItem(key)).find(
      (value): value is string => Boolean(value),
    )

  if (!legacyRaw) {
    return createSeedState()
  }

  try {
    const parsed = JSON.parse(legacyRaw) as unknown
    const migrationResult = migrateParsedState(parsed)
    if (!migrationResult) {
      return createSeedState()
    }

    if (migrationResult.didMigrate || !primaryRaw) {
      saveExecutorState(migrationResult.state)
      LEGACY_EXECUTOR_STORAGE_KEYS.forEach((key) => window.localStorage.removeItem(key))
    }

    return migrationResult.state
  } catch {
    return createSeedState()
  }
}

export function saveExecutorState(state: ExecutorState) {
  if (typeof window === 'undefined') {
    return
  }

  window.localStorage.setItem(EXECUTOR_STORAGE_KEY, JSON.stringify(toPersistedState(state)))
}

export function resetExecutorState() {
  if (typeof window === 'undefined') {
    return
  }

  window.localStorage.removeItem(EXECUTOR_STORAGE_KEY)
  LEGACY_EXECUTOR_STORAGE_KEYS.forEach((key) => window.localStorage.removeItem(key))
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

export function getProgressLogsForGoal(progressLogs: ProgressLog[], goalId?: string) {
  if (!goalId) {
    return []
  }

  return progressLogs.filter((log) => log.goalId === goalId)
}

export function getGoalProgressCount(progressLogs: ProgressLog[], goalId?: string) {
  return getProgressLogsForGoal(progressLogs, goalId).length
}

export function getProgressBreakdown(progressLogs: ProgressLog[]): ProgressBreakdownStats {
  const weekdayCount = progressLogs.filter((log) => log.contextType === 'weekday').length
  const weekendCount = progressLogs.filter((log) => log.contextType === 'weekend').length

  return {
    totalCount: progressLogs.length,
    weekdayCount,
    weekendCount,
  }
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

  const { totalCount, weekdayCount, weekendCount } = getProgressBreakdown(currentWeekLogs)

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
  if (Number.isNaN(parsed.getTime())) {
    return date || '日期未填写'
  }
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
