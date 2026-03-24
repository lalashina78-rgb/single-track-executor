import { type FormEvent, useEffect, useState } from 'react'
import { createSeedState } from '@/features/executor/seed'
import {
  clearExecutionItemReference,
  createProgressDraft,
  normalizeStageExecutionItems,
  normalizeTaskStages,
  reorderTaskStage,
  reorderStageExecutionItem,
} from '@/features/executor/logic'
import {
  createEmptyExecutorState,
  createId,
  getCurrentTask,
  getActiveStage,
  getCurrentDateString,
  getExecutionItemsForStage,
  getLabelPresetById,
  getMaintainTouchCountInCurrentWeek,
  getMaintainTouchLogsForTask,
  getMaintainTasks,
  getNowItem,
  getProgressBreakdown,
  getProgressLogsForTask,
  getStagesForTask,
  getTaskProgressCount,
  getWeeklyStats,
  LABEL_PRESETS,
  loadExecutorState,
  parseExecutorBackup,
  resetExecutorState,
  saveExecutorState,
  serializeExecutorBackup,
  sortLogsDescending,
  hasMaintainTouchOnDate,
} from '@/features/executor/store'
import type {
  ExecutorState,
  ExecutionItem,
  HierarchyMode,
  LabelPresetId,
  ProgressLog,
  Stage,
  Task,
} from '@/features/executor/types'
import type { ProgressDraft } from '@/features/executor/progressDraft'

export type Page = 'dashboard' | 'progress' | 'settings'

export interface MaintainTaskTouchState {
  task: Task
  touchedToday: boolean
  weeklyTouchCount: number
  lastTouchedDate?: string
}

interface ProgressEntryTarget {
  taskId: string
  stageId?: string
  executionItemId?: string
  allowCompleteImmediateAction: boolean
}

function createStageForTask(taskId: string, timestamp: string, hierarchyMode: HierarchyMode): Stage {
  return {
    id: createId('stage'),
    taskId,
    title: '当前阶段',
    kind: hierarchyMode === 'two_level' ? 'system' : 'user',
    active: true,
    order: 1,
    createdAt: timestamp,
    updatedAt: timestamp,
  }
}

function resolvePresetId(
  taskLabel: string,
  stageLabel: string,
  itemLabel: string,
): LabelPresetId {
  const matchedPreset = LABEL_PRESETS.find(
    (preset) =>
      preset.taskLabel === taskLabel &&
      preset.stageLabel === stageLabel &&
      preset.itemLabel === itemLabel,
  )

  return matchedPreset?.id ?? 'custom'
}

function ensureTaskHasStage(
  task: Task,
  stages: Stage[],
  hierarchyMode: HierarchyMode,
  timestamp: string,
) {
  const taskStages = getStagesForTask(stages, task.id)
  if (taskStages.length > 0) {
    const activeStage = getActiveStage(stages, task.id, task.activeStageId)
    return {
      stages: normalizeTaskStages(stages, task.id, activeStage?.id),
      activeStageId: activeStage?.id,
    }
  }

  const firstStage = createStageForTask(task.id, timestamp, hierarchyMode)
  return {
    stages: [...stages, firstStage],
    activeStageId: firstStage.id,
  }
}

export function useExecutorApp() {
  const [state, setState] = useState<ExecutorState>(() => loadExecutorState())
  const [page, setPage] = useState<Page>('dashboard')
  const [isProgressDialogOpen, setIsProgressDialogOpen] = useState(false)
  const [editingLogId, setEditingLogId] = useState<string | null>(null)
  const [progressDraft, setProgressDraft] = useState<ProgressDraft>(() => createProgressDraft())
  const [progressEntryTarget, setProgressEntryTarget] = useState<ProgressEntryTarget | null>(null)
  const [selectedMaintainTaskId, setSelectedMaintainTaskId] = useState<string | null>(null)

  useEffect(() => {
    saveExecutorState(state)
  }, [state])

  const settings = state.settings
  const currentTask = getCurrentTask(state.tasks, state.currentTaskId)
  const maintainTasks = getMaintainTasks(state.tasks, state.currentTaskId)
  const todayDate = getCurrentDateString()
  const currentStage = getActiveStage(state.stages, currentTask?.id, currentTask?.activeStageId)
  const currentTaskStages = getStagesForTask(state.stages, currentTask?.id)
  const currentStageItems = getExecutionItemsForStage(
    state.executionItems,
    currentTask?.id,
    currentStage?.id,
  )
  const nowItem = getNowItem(state.executionItems, currentTask?.id, currentStage?.id)
  const followUpItems = nowItem
    ? currentStageItems.filter((item) => item.id !== nowItem.id)
    : currentStageItems
  const currentTaskProgressLogs = sortLogsDescending(
    getProgressLogsForTask(state.progressLogs, currentTask?.id),
  )
  const weeklyStats = getWeeklyStats(currentTaskProgressLogs)
  const currentTaskProgressCount = getTaskProgressCount(state.progressLogs, currentTask?.id)
  const historyStats = getProgressBreakdown(currentTaskProgressLogs)
  const tasks = state.tasks
  const maintainTaskTouchStates: MaintainTaskTouchState[] = maintainTasks
    .map((task) => {
      const taskTouchLogs = getMaintainTouchLogsForTask(state.maintainTouchLogs, task.id)

      return {
        task,
        touchedToday: hasMaintainTouchOnDate(state.maintainTouchLogs, task.id, todayDate),
        weeklyTouchCount: getMaintainTouchCountInCurrentWeek(state.maintainTouchLogs, task.id),
        lastTouchedDate: taskTouchLogs[0]?.date,
      }
    })
    .sort((left, right) => {
      if (left.touchedToday !== right.touchedToday) {
        return left.touchedToday ? 1 : -1
      }

      if (!left.lastTouchedDate && !right.lastTouchedDate) {
        return left.task.createdAt.localeCompare(right.task.createdAt)
      }

      if (!left.lastTouchedDate) {
        return -1
      }

      if (!right.lastTouchedDate) {
        return 1
      }

      return left.lastTouchedDate.localeCompare(right.lastTouchedDate)
    })
  const isEditingProgress = editingLogId !== null
  const isThreeLevel = settings.hierarchyMode === 'three_level'
  const selectedMaintainTask = selectedMaintainTaskId
    ? state.tasks.find((task) => task.id === selectedMaintainTaskId)
    : undefined
  const selectedMaintainTaskStage = getActiveStage(
    state.stages,
    selectedMaintainTask?.id,
    selectedMaintainTask?.activeStageId,
  )
  const selectedMaintainTaskItems = selectedMaintainTask
    ? getExecutionItemsForStage(
        state.executionItems,
        selectedMaintainTask.id,
        selectedMaintainTaskStage?.id,
      )
    : []
  const selectedMaintainTaskNowItem = selectedMaintainTask
    ? getNowItem(state.executionItems, selectedMaintainTask.id, selectedMaintainTaskStage?.id)
    : undefined

  function navigate(nextPage: Page) {
    setPage(nextPage)
  }

  function openNewProgressEntry(prefillNote?: string) {
    const nextDraft = createProgressDraft(nowItem)
    if (prefillNote) {
      nextDraft.note = prefillNote
    }

    setEditingLogId(null)
    setProgressEntryTarget(
      currentTask
        ? {
            taskId: currentTask.id,
            stageId: currentStage?.id,
            executionItemId: nowItem?.id,
            allowCompleteImmediateAction: true,
          }
        : null,
    )
    setProgressDraft(nextDraft)
    setIsProgressDialogOpen(true)
  }

  function openExecutionItemProgressEntry(itemId: string) {
    const targetItem = state.executionItems.find((item) => item.id === itemId)
    if (!targetItem) {
      return
    }

    const nextDraft = createProgressDraft(targetItem)
    setSelectedMaintainTaskId(null)
    setEditingLogId(null)
    setProgressEntryTarget({
      taskId: targetItem.taskId,
      stageId: targetItem.stageId,
      executionItemId: targetItem.id,
      allowCompleteImmediateAction: false,
    })
    setProgressDraft(nextDraft)
    setIsProgressDialogOpen(true)
  }

  function openEditProgressEntry(log: ProgressLog) {
    const targetTask = state.tasks.find((task) => task.id === log.taskId)
    setSelectedMaintainTaskId(null)
    setEditingLogId(log.id)
    setProgressEntryTarget(
      targetTask
        ? {
            taskId: targetTask.id,
            stageId: log.stageId,
            executionItemId: log.executionItemId,
            allowCompleteImmediateAction: false,
          }
        : null,
    )
    setProgressDraft({
      note: log.note,
      date: log.date,
      contextType: log.contextType,
      remark: log.remark ?? '',
      completeImmediateAction: false,
    })
    setIsProgressDialogOpen(true)
  }

  function cancelProgressEntry() {
    setEditingLogId(null)
    setProgressEntryTarget(null)
    setProgressDraft(createProgressDraft())
    setIsProgressDialogOpen(false)
  }

  function updateProgressDraft(patch: Partial<ProgressDraft>) {
    setProgressDraft((currentDraft) => ({ ...currentDraft, ...patch }))
  }

  function handleSubmitProgress(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const targetTaskId = progressEntryTarget?.taskId ?? currentTask?.id
    if (!targetTaskId) {
      return
    }

    const trimmedNote = progressDraft.note.trim()
    const trimmedDate = progressDraft.date.trim()
    if (!trimmedNote) {
      return
    }
    if (!trimmedDate || Number.isNaN(new Date(`${trimmedDate}T12:00:00`).getTime())) {
      return
    }

    const timestamp = new Date().toISOString()

    setState((currentState) => {
      const activeTask = currentState.tasks.find((task) => task.id === targetTaskId)
      const activeStage = progressEntryTarget?.stageId
        ? currentState.stages.find(
            (stage) => stage.id === progressEntryTarget.stageId && stage.taskId === targetTaskId,
          )
        : getActiveStage(currentState.stages, activeTask?.id, activeTask?.activeStageId)
      const activeExecutionItem = progressEntryTarget?.executionItemId
        ? currentState.executionItems.find(
            (item) =>
              item.id === progressEntryTarget.executionItemId &&
              item.taskId === targetTaskId &&
              item.stageId === activeStage?.id,
          )
        : getNowItem(currentState.executionItems, activeTask?.id, activeStage?.id)

      let nextExecutionItems = currentState.executionItems
      const nextProgressLogs = editingLogId
        ? currentState.progressLogs.map((log) =>
            log.id === editingLogId
              ? {
                  ...log,
                  date: trimmedDate,
                  note: trimmedNote,
                  contextType: progressDraft.contextType,
                  remark: progressDraft.remark.trim() || undefined,
                  updatedAt: timestamp,
                }
              : log,
          )
        : [
            {
              id: createId('log'),
              taskId: activeTask?.id ?? targetTaskId,
              stageId: activeStage?.id,
              executionItemId: progressDraft.completeImmediateAction
                ? undefined
                : activeExecutionItem?.id,
              date: trimmedDate,
              note: trimmedNote,
              contextType: progressDraft.contextType,
              remark: progressDraft.remark.trim() || undefined,
              createdAt: timestamp,
              updatedAt: timestamp,
            },
            ...currentState.progressLogs,
          ]

      if (
        !editingLogId &&
        progressDraft.completeImmediateAction &&
        activeStage &&
        activeExecutionItem &&
        progressEntryTarget?.allowCompleteImmediateAction
      ) {
        nextExecutionItems = normalizeStageExecutionItems(
          currentState.executionItems.filter((item) => item.id !== activeExecutionItem.id),
          activeStage.id,
        )
      }

      return {
        ...currentState,
        executionItems: nextExecutionItems,
        progressLogs: nextProgressLogs,
      }
    })

    setEditingLogId(null)
    setProgressEntryTarget(null)
    setProgressDraft(createProgressDraft())
    setIsProgressDialogOpen(false)
  }

  function handleDeleteProgress(logId: string) {
    if (!window.confirm('确认删除这条进展记录吗？')) {
      return
    }

    setState((currentState) => ({
      ...currentState,
      progressLogs: currentState.progressLogs.filter((log) => log.id !== logId),
    }))

    if (editingLogId === logId) {
      setEditingLogId(null)
      setProgressEntryTarget(null)
      setProgressDraft(createProgressDraft())
      setIsProgressDialogOpen(false)
    }
  }

  function openMaintainTaskDetail(taskId: string) {
    setSelectedMaintainTaskId(taskId)
  }

  function closeMaintainTaskDetail() {
    setSelectedMaintainTaskId(null)
  }

  function updateTask(taskId: string, patch: Partial<Task>) {
    const timestamp = new Date().toISOString()
    setState((currentState) => ({
      ...currentState,
      tasks: currentState.tasks.map((task) =>
        task.id === taskId ? { ...task, ...patch, updatedAt: timestamp } : task,
      ),
    }))
  }

  function activateTask(taskId: string) {
    if (taskId === currentTask?.id) {
      return
    }

    const nextTaskName = state.tasks.find((task) => task.id === taskId)?.name
    if (!nextTaskName) {
      return
    }

    if (
      currentTask &&
      !window.confirm(
        `要把「${nextTaskName}」设为当前主线吗？当前主线「${currentTask.name}」会自动降为继续维持任务。`,
      )
    ) {
      return
    }

    const timestamp = new Date().toISOString()
    setState((currentState) => {
      const nextTask = currentState.tasks.find((task) => task.id === taskId)
      if (!nextTask) {
        return currentState
      }

      const { stages: nextStages, activeStageId } = ensureTaskHasStage(
        nextTask,
        currentState.stages,
        currentState.settings.hierarchyMode,
        timestamp,
      )

      return {
        ...currentState,
        currentTaskId: taskId,
        stages: nextStages,
        tasks: currentState.tasks.map((task) =>
          task.id === taskId || task.id === currentState.currentTaskId
            ? {
                ...task,
                activeStageId: task.id === taskId ? activeStageId : task.activeStageId,
                updatedAt: timestamp,
              }
            : task,
        ),
      }
    })
  }

  function createTask(name: string) {
    const trimmedName = name.trim()
    if (!trimmedName) {
      return undefined
    }

    const timestamp = new Date().toISOString()
    const newTaskId = createId('task')
    const firstStage = createStageForTask(newTaskId, timestamp, settings.hierarchyMode)
    const newTask: Task = {
      id: newTaskId,
      name: trimmedName,
      activeStageId: firstStage.id,
      createdAt: timestamp,
      updatedAt: timestamp,
    }

    setState((currentState) => ({
      ...currentState,
      currentTaskId: newTaskId,
      tasks: [...currentState.tasks, newTask],
      stages: [...currentState.stages, firstStage],
    }))

    return newTaskId
  }

  function deleteTask(taskId: string) {
    const task = state.tasks.find((item) => item.id === taskId)
    if (!task) {
      return
    }

    if (!window.confirm(`确认删除「${task.name}」吗？该任务的阶段、事项和相关记录会一并移除。`)) {
      return
    }

    setState((currentState) => ({
      ...currentState,
      currentTaskId:
        currentState.currentTaskId === taskId
          ? currentState.tasks.filter((item) => item.id !== taskId)[0]?.id
          : currentState.currentTaskId,
      tasks: currentState.tasks.filter((task) => task.id !== taskId),
      stages: currentState.stages.filter((stage) => stage.taskId !== taskId),
      executionItems: currentState.executionItems.filter((item) => item.taskId !== taskId),
      progressLogs: currentState.progressLogs.filter((log) => log.taskId !== taskId),
      maintainTouchLogs: currentState.maintainTouchLogs.filter((log) => log.taskId !== taskId),
    }))
  }

  function toggleMaintainTaskTouch(taskId: string) {
    const timestamp = new Date().toISOString()
    const today = getCurrentDateString()

    setState((currentState) => {
      const alreadyTouched = currentState.maintainTouchLogs.some(
        (log) => log.taskId === taskId && log.date === today,
      )

      return {
        ...currentState,
        maintainTouchLogs: alreadyTouched
          ? currentState.maintainTouchLogs.filter(
              (log) => !(log.taskId === taskId && log.date === today),
            )
          : [
              {
                id: createId('maintain-touch'),
                taskId,
                date: today,
                createdAt: timestamp,
                updatedAt: timestamp,
              },
              ...currentState.maintainTouchLogs,
            ],
      }
    })
  }

  function createStage(taskId: string, title: string) {
    const trimmedTitle = title.trim()
    if (!trimmedTitle) {
      return
    }

    const timestamp = new Date().toISOString()
    setState((currentState) => {
      const task = currentState.tasks.find((item) => item.id === taskId)
      if (!task) {
        return currentState
      }

      const taskStages = getStagesForTask(currentState.stages, taskId)
      const newStage: Stage = {
        id: createId('stage'),
        taskId,
        title: trimmedTitle,
        kind: currentState.settings.hierarchyMode === 'two_level' ? 'system' : 'user',
        active: taskStages.length === 0,
        order: taskStages.length + 1,
        createdAt: timestamp,
        updatedAt: timestamp,
      }

      const nextStages = normalizeTaskStages(
        [...currentState.stages, newStage],
        taskId,
        task.activeStageId ?? newStage.id,
      )

      return {
        ...currentState,
        stages: nextStages,
        tasks: currentState.tasks.map((task) =>
          task.id === taskId
            ? {
                ...task,
                activeStageId:
                  task.activeStageId ??
                  nextStages.find((stage) => stage.taskId === taskId && stage.active)?.id,
                updatedAt: timestamp,
              }
            : task,
        ),
      }
    })
  }

  function updateStage(stageId: string, title: string) {
    const trimmedTitle = title.trim()
    if (!trimmedTitle) {
      return
    }

    const timestamp = new Date().toISOString()
    setState((currentState) => ({
      ...currentState,
      stages: currentState.stages.map((stage) =>
        stage.id === stageId ? { ...stage, title: trimmedTitle, updatedAt: timestamp } : stage,
      ),
    }))
  }

  function activateStage(taskId: string, stageId: string) {
    const timestamp = new Date().toISOString()
    setState((currentState) => ({
      ...currentState,
      stages: normalizeTaskStages(currentState.stages, taskId, stageId),
      tasks: currentState.tasks.map((task) =>
        task.id === taskId ? { ...task, activeStageId: stageId, updatedAt: timestamp } : task,
      ),
    }))
  }

  function deleteStage(taskId: string, stageId: string) {
    const timestamp = new Date().toISOString()
    setState((currentState) => {
      const taskStages = getStagesForTask(currentState.stages, taskId)
      if (taskStages.length <= 1) {
        return currentState
      }

      const remainingStages = currentState.stages.filter((stage) => stage.id !== stageId)
      const nextStages = normalizeTaskStages(remainingStages, taskId)
      const nextActiveStage = nextStages.find(
        (stage) => stage.taskId === taskId && stage.active,
      )
      const removedItemIds = currentState.executionItems
        .filter((item) => item.stageId === stageId)
        .map((item) => item.id)
      const nextExecutionItems = currentState.executionItems.filter((item) => item.stageId !== stageId)
      const nextProgressLogs = currentState.progressLogs.map((log) => {
        if (removedItemIds.includes(log.executionItemId ?? '')) {
          return { ...log, executionItemId: undefined }
        }

        if (log.stageId === stageId) {
          return { ...log, stageId: undefined, executionItemId: undefined }
        }

        return log
      })

      return {
        ...currentState,
        stages: nextStages,
        executionItems: nextExecutionItems,
        progressLogs: nextProgressLogs,
        tasks: currentState.tasks.map((task) =>
          task.id === taskId
            ? { ...task, activeStageId: nextActiveStage?.id, updatedAt: timestamp }
            : task,
        ),
      }
    })
  }

  function reorderStage(taskId: string, stageId: string, targetStageId: string) {
    setState((currentState) => ({
      ...currentState,
      stages: reorderTaskStage(currentState.stages, taskId, stageId, targetStageId),
    }))
  }

  function addExecutionItem(taskId: string, stageId: string, title: string) {
    const trimmedTitle = title.trim()
    if (!trimmedTitle) {
      return
    }

    const timestamp = new Date().toISOString()
    setState((currentState) => {
      const stageItems = getExecutionItemsForStage(currentState.executionItems, taskId, stageId)
      const activeNowItem = getNowItem(currentState.executionItems, taskId, stageId)
      const newItem: ExecutionItem = {
        id: createId('item'),
        taskId,
        stageId,
        title: trimmedTitle,
        isNow: stageItems.length === 0,
        order: stageItems.length + 1,
        createdAt: timestamp,
        updatedAt: timestamp,
      }

      return {
        ...currentState,
        executionItems: normalizeStageExecutionItems(
          [...currentState.executionItems, newItem],
          stageId,
          activeNowItem?.id ?? newItem.id,
        ),
      }
    })
  }

  function updateExecutionItem(
    itemId: string,
    patch: Partial<Pick<ExecutionItem, 'title' | 'remark'>>,
  ) {
    const timestamp = new Date().toISOString()
    setState((currentState) => ({
      ...currentState,
      executionItems: currentState.executionItems.map((item) =>
        item.id === itemId
          ? {
              ...item,
              ...patch,
              title: patch.title?.trim() || item.title,
              remark: patch.remark?.trim() || undefined,
              updatedAt: timestamp,
            }
          : item,
      ),
    }))
  }

  function deleteExecutionItem(stageId: string, itemId: string) {
    if (!window.confirm('确认删除这个执行事项吗？')) {
      return
    }

    setState((currentState) => {
      const item = currentState.executionItems.find((entry) => entry.id === itemId)
      const stageItems = item
        ? getExecutionItemsForStage(currentState.executionItems, item.taskId, stageId)
        : []
      const preferredNowItemId = stageItems.find((entry) => entry.isNow)?.id ?? stageItems[0]?.id

      return {
        ...currentState,
        executionItems: normalizeStageExecutionItems(
          currentState.executionItems.filter((entry) => entry.id !== itemId),
          stageId,
          preferredNowItemId === itemId ? undefined : preferredNowItemId,
        ),
        progressLogs: clearExecutionItemReference(currentState.progressLogs, itemId),
      }
    })
  }

  function setNowExecutionItem(stageId: string, itemId: string) {
    setState((currentState) => ({
      ...currentState,
      executionItems: normalizeStageExecutionItems(currentState.executionItems, stageId, itemId),
    }))
  }

  function reorderExecutionItem(stageId: string, itemId: string, targetItemId: string) {
    setState((currentState) => ({
      ...currentState,
      executionItems: reorderStageExecutionItem(
        currentState.executionItems,
        stageId,
        itemId,
        targetItemId,
      ),
    }))
  }

  function updateHierarchyMode(hierarchyMode: HierarchyMode) {
    const timestamp = new Date().toISOString()
    setState((currentState) => {
      let nextTasks = currentState.tasks
      let nextStages = currentState.stages

      if (hierarchyMode === 'two_level') {
        nextStages = currentState.stages.map((stage) =>
          stage.kind === 'user' && getStagesForTask(currentState.stages, stage.taskId).length === 1
            ? { ...stage, kind: 'system', updatedAt: timestamp }
            : stage,
        )
      }

      nextTasks = nextTasks.map((task) => {
        const activeStage = getActiveStage(nextStages, task.id, task.activeStageId)
        return { ...task, activeStageId: activeStage?.id, updatedAt: timestamp }
      })

      return {
        ...currentState,
        settings: {
          ...currentState.settings,
          hierarchyMode,
          updatedAt: timestamp,
        },
        tasks: nextTasks,
        stages: nextStages,
      }
    })
  }

  function applyLabelPreset(labelPresetId: Exclude<LabelPresetId, 'custom'>) {
    const preset = getLabelPresetById(labelPresetId)
    if (!preset) {
      return
    }

    const timestamp = new Date().toISOString()
    setState((currentState) => ({
      ...currentState,
      settings: {
        ...currentState.settings,
        labelPresetId,
        taskLabel: preset.taskLabel,
        stageLabel: preset.stageLabel,
        itemLabel: preset.itemLabel,
        updatedAt: timestamp,
      },
    }))
  }

  function updateLabel(
    field: 'taskLabel' | 'stageLabel' | 'itemLabel',
    value: string,
  ) {
    const timestamp = new Date().toISOString()
    setState((currentState) => {
      const nextSettings = {
        ...currentState.settings,
        [field]: value,
        updatedAt: timestamp,
      }

      return {
        ...currentState,
        settings: {
          ...nextSettings,
          labelPresetId: resolvePresetId(
            nextSettings.taskLabel,
            nextSettings.stageLabel,
            nextSettings.itemLabel,
          ),
        },
      }
    })
  }

  function applyHydratedState(nextState: ExecutorState) {
    setState(nextState)
    setEditingLogId(null)
    setProgressEntryTarget(null)
    setSelectedMaintainTaskId(null)

    const nextTask = getCurrentTask(nextState.tasks, nextState.currentTaskId)
    const nextStage = getActiveStage(nextState.stages, nextTask?.id, nextTask?.activeStageId)
    const nextNowItem = getNowItem(nextState.executionItems, nextTask?.id, nextStage?.id)
    setProgressDraft(createProgressDraft(nextNowItem))
    setIsProgressDialogOpen(false)
    setPage('dashboard')
  }

  function getBackupFileName() {
    const now = new Date()
    const year = now.getFullYear()
    const month = `${now.getMonth() + 1}`.padStart(2, '0')
    const day = `${now.getDate()}`.padStart(2, '0')
    return `single-track-executor-backup-${year}-${month}-${day}.json`
  }

  function handleExportBackup() {
    const backupContent = serializeExecutorBackup(state)
    const blob = new Blob([backupContent], { type: 'application/json;charset=utf-8' })
    const url = window.URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = getBackupFileName()
    document.body.appendChild(anchor)
    anchor.click()
    document.body.removeChild(anchor)
    window.URL.revokeObjectURL(url)
  }

  async function handleImportBackup(file: File | null) {
    if (!file) {
      return
    }

    try {
      const content = await file.text()
      const importedState = parseExecutorBackup(content)
      if (!importedState) {
        window.alert('导入失败：文件格式不正确或内容不可用。')
        return
      }

      applyHydratedState(importedState)
      window.alert('导入成功：已应用备份数据。')
    } catch {
      window.alert('导入失败：读取文件时出现异常。')
    }
  }

  function handleClearData() {
    if (!window.confirm('确认清空所有数据吗？此操作不可撤销。')) {
      return
    }

    resetExecutorState()
    applyHydratedState(createEmptyExecutorState())
  }

  function handleResetSeedData() {
    if (!window.confirm('确认重置为 seed data 吗？当前本地数据会被覆盖。')) {
      return
    }

    const seedState = createSeedState()
    resetExecutorState()
    applyHydratedState(seedState)
  }

  return {
    page,
    navigate,
    settings,
    currentTask,
    currentStage,
    currentTaskStages,
    currentStageItems,
    nowItem,
    followUpItems,
    maintainTasks,
    maintainTaskTouchStates,
    selectedMaintainTask,
    selectedMaintainTaskStage,
    selectedMaintainTaskItems,
    selectedMaintainTaskNowItem,
    progressEntryTarget,
    currentTaskProgressCount,
    historyStats,
    weeklyStats,
    currentTaskProgressLogs,
    tasks,
    stages: state.stages,
    executionItems: state.executionItems,
    progressLogs: state.progressLogs,
    isThreeLevel,
    isProgressDialogOpen,
    isEditingProgress,
    progressDraft,
    openNewProgressEntry,
    openExecutionItemProgressEntry,
    openEditProgressEntry,
    cancelProgressEntry,
    openMaintainTaskDetail,
    closeMaintainTaskDetail,
    updateProgressDraft,
    handleSubmitProgress,
    handleDeleteProgress,
    updateTask,
    activateTask,
    createTask,
    deleteTask,
    toggleMaintainTaskTouch,
    createStage,
    updateStage,
    activateStage,
    deleteStage,
    reorderStage,
    addExecutionItem,
    updateExecutionItem,
    deleteExecutionItem,
    setNowExecutionItem,
    reorderExecutionItem,
    updateHierarchyMode,
    applyLabelPreset,
    updateLabel,
    handleExportBackup,
    handleImportBackup,
    handleClearData,
    handleResetSeedData,
  }
}
