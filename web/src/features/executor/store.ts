import { createDefaultWorkspaceSettings, createSeedState } from '@/features/executor/seed'
import type {
  ContextType,
  ExecutionItem,
  ExecutorState,
  HierarchyMode,
  LabelPresetId,
  MaintainTouchLog,
  ProgressLog,
  Stage,
  StageKind,
  Task,
  WorkspaceSettings,
} from '@/features/executor/types'

export const EXECUTOR_STORAGE_KEY = 'single-track-executor-state'
export const EXECUTOR_STORAGE_VERSION = 5

const LEGACY_EXECUTOR_STORAGE_KEYS = ['single-track-executor-state-v1'] as const

interface LegacyNextActionLike {
  id?: unknown
  goalId?: unknown
  title?: unknown
  isDefault?: unknown
  order?: unknown
  createdAt?: unknown
  updatedAt?: unknown
}

interface LegacyProgressLogLike {
  id?: unknown
  goalId?: unknown
  date?: unknown
  note?: unknown
  contextType?: unknown
  remark?: unknown
  createdAt?: unknown
  updatedAt?: unknown
}

interface LegacyExecutorStateLike {
  goals: unknown[]
  nextActions: unknown[]
  progressLogs: unknown[]
}

interface ExecutorStateV3Like {
  settings?: unknown
  currentTaskId?: unknown
  tasks: unknown[]
  stages: unknown[]
  executionItems: unknown[]
  progressLogs: unknown[]
  maintainTouchLogs?: unknown
}

interface PersistedExecutorStateV3 {
  version: number
  state: ExecutorStateV3Like | LegacyExecutorStateLike
}

interface MigrationResult {
  state: ExecutorState
  didMigrate: boolean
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

export const LABEL_PRESETS: Array<{
  id: Exclude<LabelPresetId, 'custom'>
  taskLabel: string
  stageLabel: string
  itemLabel: string
}> = [
  {
    id: 'task_stage_item',
    taskLabel: '任务',
    stageLabel: '阶段目标',
    itemLabel: '执行事项',
  },
  {
    id: 'project_milestone_next',
    taskLabel: '项目',
    stageLabel: '里程碑',
    itemLabel: '下一步',
  },
  {
    id: 'direction_module_practice',
    taskLabel: '方向',
    stageLabel: '模块',
    itemLabel: '练习',
  },
]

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

export function getCurrentDateString() {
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

function asLegacyExecutorStateLike(value: unknown): LegacyExecutorStateLike | null {
  if (!isRecord(value)) {
    return null
  }

  const { goals, nextActions, progressLogs } = value
  if (!Array.isArray(goals) || !Array.isArray(nextActions) || !Array.isArray(progressLogs)) {
    return null
  }

  return { goals, nextActions, progressLogs }
}

function asExecutorStateV3Like(value: unknown): ExecutorStateV3Like | null {
  if (!isRecord(value)) {
    return null
  }

  const { tasks, stages, executionItems, progressLogs } = value
  if (
    !Array.isArray(tasks) ||
    !Array.isArray(stages) ||
    !Array.isArray(executionItems) ||
    !Array.isArray(progressLogs)
  ) {
    return null
  }

  return {
    settings: value.settings,
    currentTaskId: value.currentTaskId,
    tasks,
    stages,
    executionItems,
    progressLogs,
    maintainTouchLogs: value.maintainTouchLogs,
  }
}

function isPersistedExecutorState(value: unknown): value is PersistedExecutorStateV3 {
  if (!isRecord(value) || typeof value.version !== 'number') {
    return false
  }

  return asExecutorStateV3Like(value.state) !== null || asLegacyExecutorStateLike(value.state) !== null
}

function sanitizeHierarchyMode(value: unknown): HierarchyMode | undefined {
  return value === 'two_level' || value === 'three_level' ? value : undefined
}

function sanitizeLabelPresetId(value: unknown): LabelPresetId | undefined {
  return LABEL_PRESETS.some((preset) => preset.id === value) || value === 'custom'
    ? (value as LabelPresetId)
    : undefined
}

function sanitizeSettings(rawSettings: unknown, timestamp: string): WorkspaceSettings {
  const defaults = createDefaultWorkspaceSettings(timestamp)
  if (!isRecord(rawSettings)) {
    return defaults
  }

  return {
    hierarchyMode: sanitizeHierarchyMode(rawSettings.hierarchyMode) ?? defaults.hierarchyMode,
    labelPresetId: sanitizeLabelPresetId(rawSettings.labelPresetId) ?? defaults.labelPresetId,
    taskLabel: readString(rawSettings.taskLabel)?.trim() || defaults.taskLabel,
    stageLabel: readString(rawSettings.stageLabel)?.trim() || defaults.stageLabel,
    itemLabel: readString(rawSettings.itemLabel)?.trim() || defaults.itemLabel,
    createdAt: readString(rawSettings.createdAt) ?? defaults.createdAt,
    updatedAt: readString(rawSettings.updatedAt) ?? defaults.updatedAt,
  }
}

function sanitizeTasks(rawTasks: unknown[], timestamp: string) {
  const usedTaskIds = new Set<string>()
  return rawTasks.flatMap((task, index): Task[] => {
    if (!isRecord(task)) {
      return []
    }

    const id = ensureUniqueId(readString(task.id) ?? '', usedTaskIds, `task-${index + 1}`)
    return [
      {
        id,
        name: readString(task.name)?.trim() || '未命名任务',
        activeStageId: readString(task.activeStageId)?.trim() || undefined,
        createdAt: readString(task.createdAt) ?? timestamp,
        updatedAt: readString(task.updatedAt) ?? timestamp,
      },
    ]
  })
}

function resolveCurrentTaskId(rawCurrentTaskId: unknown, rawTasks: unknown[], tasks: Task[]) {
  const explicitCurrentTaskId = readString(rawCurrentTaskId)?.trim()
  if (explicitCurrentTaskId && tasks.some((task) => task.id === explicitCurrentTaskId)) {
    return explicitCurrentTaskId
  }

  const inferredLegacyCurrentTaskId = rawTasks.flatMap((task) => {
    if (!isRecord(task)) {
      return []
    }

    const id = readString(task.id)?.trim()
    if (!id) {
      return []
    }

    if (task.role === 'focus' && readBoolean(task.active) === true) {
      return [id]
    }

    return []
  })[0]

  if (inferredLegacyCurrentTaskId && tasks.some((task) => task.id === inferredLegacyCurrentTaskId)) {
    return inferredLegacyCurrentTaskId
  }

  const firstLegacyFocusTaskId = rawTasks.flatMap((task) => {
    if (!isRecord(task) || task.role !== 'focus') {
      return []
    }

    const id = readString(task.id)?.trim()
    return id ? [id] : []
  })[0]

  if (firstLegacyFocusTaskId && tasks.some((task) => task.id === firstLegacyFocusTaskId)) {
    return firstLegacyFocusTaskId
  }

  return tasks[0]?.id
}

function normalizeStagesAndTasks(rawStages: unknown[], rawTasks: Task[], timestamp: string) {
  const usedStageIds = new Set<string>()
  const taskIds = new Set(rawTasks.map((task) => task.id))
  const groupedStages = new Map<string, Stage[]>()

  rawStages.forEach((stage, index) => {
    if (!isRecord(stage)) {
      return
    }

    const taskId = readString(stage.taskId)
    if (!taskId || !taskIds.has(taskId)) {
      return
    }

    const kindRaw = readString(stage.kind)
    const kind: StageKind = kindRaw === 'system' ? 'system' : 'user'
    const normalizedStage: Stage = {
      id: ensureUniqueId(readString(stage.id) ?? '', usedStageIds, `stage-${index + 1}`),
      taskId,
      title: readString(stage.title)?.trim() || '当前阶段',
      kind,
      active: readBoolean(stage.active) === true,
      order: readNumber(stage.order) ?? index + 1,
      createdAt: readString(stage.createdAt) ?? timestamp,
      updatedAt: readString(stage.updatedAt) ?? timestamp,
    }

    const currentStages = groupedStages.get(taskId) ?? []
    currentStages.push(normalizedStage)
    groupedStages.set(taskId, currentStages)
  })

  const nextStages: Stage[] = []
  const nextTasks = rawTasks.map((task) => {
    const grouped = [...(groupedStages.get(task.id) ?? [])].sort((left, right) => left.order - right.order)
    if (grouped.length === 0) {
      return { ...task, activeStageId: undefined }
    }

    const preferredActiveStageId =
      task.activeStageId && grouped.some((stage) => stage.id === task.activeStageId)
        ? task.activeStageId
        : grouped.find((stage) => stage.active)?.id ?? grouped[0].id

    nextStages.push(
      ...grouped.map((stage, index) => ({
        ...stage,
        order: index + 1,
        active: stage.id === preferredActiveStageId,
      })),
    )

    return { ...task, activeStageId: preferredActiveStageId }
  })

  return { tasks: nextTasks, stages: nextStages }
}

function sanitizeExecutionItems(
  rawItems: unknown[],
  tasks: Task[],
  stages: Stage[],
  timestamp: string,
) {
  const taskIds = new Set(tasks.map((task) => task.id))
  const stageMap = new Map(stages.map((stage) => [stage.id, stage] as const))
  const usedItemIds = new Set<string>()
  const groupedItems = new Map<string, ExecutionItem[]>()

  rawItems.forEach((item, index) => {
    if (!isRecord(item)) {
      return
    }

    const taskId = readString(item.taskId)
    const stageId = readString(item.stageId)
    if (!taskId || !stageId || !taskIds.has(taskId)) {
      return
    }

    const stage = stageMap.get(stageId)
    if (!stage || stage.taskId !== taskId) {
      return
    }

    const normalizedItem: ExecutionItem = {
      id: ensureUniqueId(readString(item.id) ?? '', usedItemIds, `item-${index + 1}`),
      taskId,
      stageId,
      title: readString(item.title)?.trim() || '未命名执行事项',
      plannedAt: readString(item.plannedAt)?.trim() || undefined,
      isNow: readBoolean(item.isNow) === true,
      order: readNumber(item.order) ?? index + 1,
      createdAt: readString(item.createdAt) ?? timestamp,
      updatedAt: readString(item.updatedAt) ?? timestamp,
    }

    const currentItems = groupedItems.get(stageId) ?? []
    currentItems.push(normalizedItem)
    groupedItems.set(stageId, currentItems)
  })

  const normalizedItems: ExecutionItem[] = []
  stages.forEach((stage) => {
    const items = [...(groupedItems.get(stage.id) ?? [])].sort((left, right) => left.order - right.order)
    const nowItemId = items.find((item) => item.isNow)?.id ?? items[0]?.id
    normalizedItems.push(
      ...items.map((item, index) => ({
        ...item,
        order: index + 1,
        isNow: item.id === nowItemId,
      })),
    )
  })

  return normalizedItems
}

function sanitizeProgressLogs(
  rawLogs: unknown[],
  tasks: Task[],
  stages: Stage[],
  items: ExecutionItem[],
  timestamp: string,
) {
  const taskIds = new Set(tasks.map((task) => task.id))
  const stageMap = new Map(stages.map((stage) => [stage.id, stage] as const))
  const itemMap = new Map(items.map((item) => [item.id, item] as const))
  const activeStageMap = new Map(
    tasks
      .filter((task): task is Task & { activeStageId: string } => Boolean(task.activeStageId))
      .map((task) => [task.id, task.activeStageId] as const),
  )
  const usedLogIds = new Set<string>()
  const fallbackDate = getCurrentDateString()

  return rawLogs.flatMap((log, index): ProgressLog[] => {
    if (!isRecord(log)) {
      return []
    }

    const taskId = readString(log.taskId)
    if (!taskId || !taskIds.has(taskId)) {
      return []
    }

    const rawStageId = readString(log.stageId)?.trim()
    const stageId =
      rawStageId && stageMap.get(rawStageId)?.taskId === taskId
        ? rawStageId
        : activeStageMap.get(taskId)

    const rawExecutionItemId = readString(log.executionItemId)?.trim()
    const executionItemId =
      rawExecutionItemId &&
      itemMap.get(rawExecutionItemId)?.taskId === taskId &&
      (!stageId || itemMap.get(rawExecutionItemId)?.stageId === stageId)
        ? rawExecutionItemId
        : undefined

    const date = readString(log.date)?.trim() || fallbackDate
    const contextTypeRaw = readString(log.contextType)
    const contextType =
      contextTypeRaw === 'weekday' || contextTypeRaw === 'weekend'
        ? contextTypeRaw
        : inferContextType(date)

    return [
      {
        id: ensureUniqueId(readString(log.id) ?? '', usedLogIds, `log-${index + 1}`),
        taskId,
        stageId,
        executionItemId,
        date,
        note: readString(log.note)?.trim() || '未填写进展内容',
        contextType,
        remark: readString(log.remark)?.trim() || undefined,
        createdAt: readString(log.createdAt) ?? timestamp,
        updatedAt: readString(log.updatedAt) ?? timestamp,
      },
    ]
  })
}

function sanitizeMaintainTouchLogs(rawLogs: unknown, tasks: Task[], timestamp: string) {
  if (!Array.isArray(rawLogs)) {
    return []
  }

  const taskIds = new Set(tasks.map((task) => task.id))
  const usedTouchIds = new Set<string>()
  const fallbackDate = getCurrentDateString()
  const uniqueTouches = new Map<string, MaintainTouchLog>()

  rawLogs.forEach((log, index) => {
    if (!isRecord(log)) {
      return
    }

    const taskId = readString(log.taskId)?.trim()
    if (!taskId || !taskIds.has(taskId)) {
      return
    }

    const date = readString(log.date)?.trim() || fallbackDate
    const uniqueKey = `${taskId}:${date}`
    if (uniqueTouches.has(uniqueKey)) {
      return
    }

    uniqueTouches.set(uniqueKey, {
      id: ensureUniqueId(readString(log.id) ?? '', usedTouchIds, `maintain-touch-${index + 1}`),
      taskId,
      date,
      createdAt: readString(log.createdAt) ?? timestamp,
      updatedAt: readString(log.updatedAt) ?? timestamp,
    })
  })

  return [...uniqueTouches.values()].sort((left, right) => right.date.localeCompare(left.date))
}

function sanitizeExecutorStateV3(stateLike: ExecutorStateV3Like): ExecutorState {
  const timestamp = new Date().toISOString()
  const settings = sanitizeSettings(stateLike.settings, timestamp)
  const rawTasks = sanitizeTasks(stateLike.tasks, timestamp)
  const currentTaskId = resolveCurrentTaskId(stateLike.currentTaskId, stateLike.tasks, rawTasks)
  const { tasks, stages } = normalizeStagesAndTasks(stateLike.stages, rawTasks, timestamp)
  const executionItems = sanitizeExecutionItems(stateLike.executionItems, tasks, stages, timestamp)
  const progressLogs = sanitizeProgressLogs(
    stateLike.progressLogs,
    tasks,
    stages,
    executionItems,
    timestamp,
  )
  const maintainTouchLogs = sanitizeMaintainTouchLogs(stateLike.maintainTouchLogs, tasks, timestamp)

  return {
    settings,
    currentTaskId,
    tasks,
    stages,
    executionItems,
    progressLogs,
    maintainTouchLogs,
  }
}

function sanitizeLegacyGoals(rawGoals: unknown[], timestamp: string) {
  const usedTaskIds = new Set<string>()
  const tasks = rawGoals.flatMap((goal, index): Array<Task & { legacyStageTitle?: string; legacyType?: string; legacyActive?: boolean }> => {
    if (!isRecord(goal)) {
      return []
    }

    const type = goal.type
    if (type !== 'main' && type !== 'maintain') {
      return []
    }

    const id = ensureUniqueId(readString(goal.id) ?? '', usedTaskIds, `task-${index + 1}`)

    return [
      {
        id,
        name: readString(goal.name)?.trim() || '未命名任务',
        activeStageId: undefined,
        legacyStageTitle: readString(goal.currentStage)?.trim() || undefined,
        legacyType: type,
        legacyActive: readBoolean(goal.active) === true,
        createdAt: readString(goal.createdAt) ?? timestamp,
        updatedAt: readString(goal.updatedAt) ?? timestamp,
      },
    ]
  })

  return tasks
}

function migrateLegacyState(stateLike: LegacyExecutorStateLike): ExecutorState {
  const timestamp = new Date().toISOString()
  const settings = createDefaultWorkspaceSettings(timestamp)
  const legacyTasks = sanitizeLegacyGoals(stateLike.goals, timestamp)
  const currentTaskId =
    legacyTasks.find((task) => task.legacyType === 'main' && task.legacyActive)?.id ??
    legacyTasks.find((task) => task.legacyType === 'main')?.id ??
    legacyTasks[0]?.id
  const mainTasks = legacyTasks.filter((task) => task.legacyType === 'main')
  const stages: Stage[] = mainTasks.map((task) => {
    const stageId = `stage-${task.id}-1`
    task.activeStageId = stageId
    return {
      id: stageId,
      taskId: task.id,
      title: task.legacyStageTitle || '当前阶段',
      kind: 'user',
      active: true,
      order: 1,
      createdAt: task.createdAt,
      updatedAt: task.updatedAt,
    }
  })

  const stageMap = new Map(stages.map((stage) => [stage.taskId, stage.id] as const))
  const mainTaskIds = new Set(mainTasks.map((task) => task.id))
  const usedItemIds = new Set<string>()
  const groupedItems = new Map<string, ExecutionItem[]>()

  stateLike.nextActions.forEach((rawAction, index) => {
    const action = rawAction as LegacyNextActionLike
    const taskId = readString(action.goalId)
    const stageId = taskId ? stageMap.get(taskId) : undefined
    if (!taskId || !stageId || !mainTaskIds.has(taskId)) {
      return
    }

    const item: ExecutionItem = {
      id: ensureUniqueId(readString(action.id) ?? '', usedItemIds, `item-${index + 1}`),
      taskId,
      stageId,
      title: readString(action.title)?.trim() || '未命名执行事项',
      isNow: readBoolean(action.isDefault) === true,
      order: readNumber(action.order) ?? index + 1,
      createdAt: readString(action.createdAt) ?? timestamp,
      updatedAt: readString(action.updatedAt) ?? timestamp,
    }

    const currentItems = groupedItems.get(stageId) ?? []
    currentItems.push(item)
    groupedItems.set(stageId, currentItems)
  })

  const executionItems: ExecutionItem[] = []
  stages.forEach((stage) => {
    const items = [...(groupedItems.get(stage.id) ?? [])].sort((left, right) => left.order - right.order)
    const nowItemId = items.find((item) => item.isNow)?.id ?? items[0]?.id
    executionItems.push(
      ...items.map((item, index) => ({
        ...item,
        order: index + 1,
        isNow: item.id === nowItemId,
      })),
    )
  })

  const usedLogIds = new Set<string>()
  const fallbackDate = getCurrentDateString()
  const progressLogs = stateLike.progressLogs.flatMap((rawLog, index): ProgressLog[] => {
    const log = rawLog as LegacyProgressLogLike
    const taskId = readString(log.goalId)
    const stageId = taskId ? stageMap.get(taskId) : undefined
    if (!taskId || !stageId || !mainTaskIds.has(taskId)) {
      return []
    }

    const date = readString(log.date)?.trim() || fallbackDate
    const contextTypeRaw = readString(log.contextType)
    const contextType =
      contextTypeRaw === 'weekday' || contextTypeRaw === 'weekend'
        ? contextTypeRaw
        : inferContextType(date)

    return [
      {
        id: ensureUniqueId(readString(log.id) ?? '', usedLogIds, `log-${index + 1}`),
        taskId,
        stageId,
        date,
        note: readString(log.note)?.trim() || '未填写进展内容',
        contextType,
        remark: readString(log.remark)?.trim() || undefined,
        createdAt: readString(log.createdAt) ?? timestamp,
        updatedAt: readString(log.updatedAt) ?? timestamp,
      },
    ]
  })

  const tasks: Task[] = legacyTasks.map(
    ({ legacyStageTitle: _legacyStageTitle, legacyType: _legacyType, legacyActive: _legacyActive, ...task }) => task,
  )

  return {
    settings,
    currentTaskId,
    tasks,
    stages,
    executionItems,
    progressLogs,
    maintainTouchLogs: [],
  }
}

function migrateParsedState(parsed: unknown): MigrationResult | null {
  if (isPersistedExecutorState(parsed)) {
    const nextStateV3 = asExecutorStateV3Like(parsed.state)
    if (nextStateV3) {
      return {
        state: sanitizeExecutorStateV3(nextStateV3),
        didMigrate: parsed.version !== EXECUTOR_STORAGE_VERSION,
      }
    }

    const legacyState = asLegacyExecutorStateLike(parsed.state)
    if (legacyState) {
      return {
        state: migrateLegacyState(legacyState),
        didMigrate: true,
      }
    }
  }

  const stateV3 = asExecutorStateV3Like(parsed)
  if (stateV3) {
    return {
      state: sanitizeExecutorStateV3(stateV3),
      didMigrate: true,
    }
  }

  const legacyState = asLegacyExecutorStateLike(parsed)
  if (legacyState) {
    return {
      state: migrateLegacyState(legacyState),
      didMigrate: true,
    }
  }

  return null
}

export function migrateExecutorState(payload: unknown): ExecutorState | null {
  return migrateParsedState(payload)?.state ?? null
}

export function createEmptyExecutorState(): ExecutorState {
  const timestamp = new Date().toISOString()
  return {
    settings: createDefaultWorkspaceSettings(timestamp),
    currentTaskId: undefined,
    tasks: [],
    stages: [],
    executionItems: [],
    progressLogs: [],
    maintainTouchLogs: [],
  }
}

export function toPersistedState(state: ExecutorState) {
  return {
    version: EXECUTOR_STORAGE_VERSION,
    state,
  }
}

export function serializeExecutorBackup(state: ExecutorState) {
  return JSON.stringify(toPersistedState(state), null, 2)
}

export function parseExecutorBackup(raw: string): ExecutorState | null {
  try {
    const parsed = JSON.parse(raw) as unknown
    return migrateExecutorState(parsed)
  } catch {
    return null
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

export function getLabelPresetById(labelPresetId: LabelPresetId) {
  return LABEL_PRESETS.find((preset) => preset.id === labelPresetId)
}

export function getCurrentTask(tasks: Task[], currentTaskId?: string) {
  if (!currentTaskId) {
    return undefined
  }

  return tasks.find((task) => task.id === currentTaskId)
}

export function getMaintainTasks(tasks: Task[], currentTaskId?: string) {
  return tasks.filter((task) => task.id !== currentTaskId)
}

export function getMaintainTouchLogsForTask(maintainTouchLogs: MaintainTouchLog[], taskId?: string) {
  if (!taskId) {
    return []
  }

  return maintainTouchLogs
    .filter((log) => log.taskId === taskId)
    .sort((left, right) => right.date.localeCompare(left.date))
}

export function hasMaintainTouchOnDate(
  maintainTouchLogs: MaintainTouchLog[],
  taskId: string | undefined,
  date: string,
) {
  if (!taskId) {
    return false
  }

  return maintainTouchLogs.some((log) => log.taskId === taskId && log.date === date)
}

export function getStagesForTask(stages: Stage[], taskId?: string) {
  if (!taskId) {
    return []
  }

  return stages
    .filter((stage) => stage.taskId === taskId)
    .sort((left, right) => left.order - right.order)
}

export function getActiveStage(stages: Stage[], taskId?: string, activeStageId?: string) {
  const taskStages = getStagesForTask(stages, taskId)
  if (taskStages.length === 0) {
    return undefined
  }

  if (activeStageId) {
    const preferred = taskStages.find((stage) => stage.id === activeStageId)
    if (preferred) {
      return preferred
    }
  }

  return taskStages.find((stage) => stage.active) ?? taskStages[0]
}

export function getExecutionItemsForStage(
  executionItems: ExecutionItem[],
  taskId?: string,
  stageId?: string,
) {
  if (!taskId || !stageId) {
    return []
  }

  return executionItems
    .filter((item) => item.taskId === taskId && item.stageId === stageId)
    .sort((left, right) => left.order - right.order)
}

export function getNowItem(
  executionItems: ExecutionItem[],
  taskId?: string,
  stageId?: string,
) {
  const items = getExecutionItemsForStage(executionItems, taskId, stageId)
  return items.find((item) => item.isNow) ?? items[0]
}

export function getProgressLogsForTask(progressLogs: ProgressLog[], taskId?: string) {
  if (!taskId) {
    return []
  }

  return progressLogs.filter((log) => log.taskId === taskId)
}

export function getTaskProgressCount(progressLogs: ProgressLog[], taskId?: string) {
  return getProgressLogsForTask(progressLogs, taskId).length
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

export function getMaintainTouchCountInCurrentWeek(
  maintainTouchLogs: MaintainTouchLog[],
  taskId?: string,
) {
  const taskTouchLogs = getMaintainTouchLogsForTask(maintainTouchLogs, taskId)
  const today = new Date()
  const weekStart = getWeekStart(today)
  const weekEnd = getWeekEnd(today)

  return taskTouchLogs.filter((log) => {
    const date = new Date(`${log.date}T12:00:00`)
    return date >= weekStart && date <= weekEnd
  }).length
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
      statusText: '本周状态正常',
      statusVariant: 'success',
    }
  }

  if (totalCount > 0 && weekendCount > weekdayCount) {
    return {
      totalCount,
      weekdayCount,
      weekendCount,
      statusText: '本周更依赖周末',
      statusVariant: 'warning',
    }
  }

  return {
    totalCount,
    weekdayCount,
    weekendCount,
    statusText: '本周触达不足',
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
