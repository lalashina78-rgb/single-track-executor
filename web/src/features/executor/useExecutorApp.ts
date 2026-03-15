import { type FormEvent, useEffect, useState } from 'react'
import { createSeedState } from '@/features/executor/seed'
import {
  clearExecutionItemReference,
  createProgressDraft,
  normalizeStageExecutionItems,
  normalizeTaskStages,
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
  const [newFocusTaskName, setNewFocusTaskName] = useState('')
  const [newMaintainTaskName, setNewMaintainTaskName] = useState('')
  const [newStageTitle, setNewStageTitle] = useState('')
  const [newExecutionItemTitle, setNewExecutionItemTitle] = useState('')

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
  const maintainTaskTouchStates: MaintainTaskTouchState[] = maintainTasks.map((task) => {
    const taskTouchLogs = getMaintainTouchLogsForTask(state.maintainTouchLogs, task.id)

    return {
      task,
      touchedToday: hasMaintainTouchOnDate(state.maintainTouchLogs, task.id, todayDate),
      weeklyTouchCount: getMaintainTouchCountInCurrentWeek(state.maintainTouchLogs, task.id),
      lastTouchedDate: taskTouchLogs[0]?.date,
    }
  })
  const isEditingProgress = editingLogId !== null
  const isThreeLevel = settings.hierarchyMode === 'three_level'

  function navigate(nextPage: Page) {
    setPage(nextPage)
  }

  function openNewProgressEntry(prefillNote?: string) {
    const nextDraft = createProgressDraft(nowItem)
    if (prefillNote) {
      nextDraft.note = prefillNote
    }

    setEditingLogId(null)
    setProgressDraft(nextDraft)
    setIsProgressDialogOpen(true)
  }

  function openEditProgressEntry(log: ProgressLog) {
    setEditingLogId(log.id)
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
    setProgressDraft(createProgressDraft())
    setIsProgressDialogOpen(false)
  }

  function updateProgressDraft(patch: Partial<ProgressDraft>) {
    setProgressDraft((currentDraft) => ({ ...currentDraft, ...patch }))
  }

  function handleSubmitProgress(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!currentTask) {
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
      const activeTask = getCurrentTask(currentState.tasks, currentState.currentTaskId)
      const activeStage = getActiveStage(currentState.stages, activeTask?.id, activeTask?.activeStageId)
      const activeNowItem = getNowItem(currentState.executionItems, activeTask?.id, activeStage?.id)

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
              taskId: activeTask?.id ?? currentTask.id,
              stageId: activeStage?.id,
              executionItemId: progressDraft.completeImmediateAction
                ? undefined
                : activeNowItem?.id,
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
        activeNowItem
      ) {
        nextExecutionItems = normalizeStageExecutionItems(
          currentState.executionItems.filter((item) => item.id !== activeNowItem.id),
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
      setProgressDraft(createProgressDraft())
      setIsProgressDialogOpen(false)
    }
  }

  function updateCurrentTask(patch: Partial<Task>) {
    if (!currentTask) {
      return
    }

    const timestamp = new Date().toISOString()
    setState((currentState) => ({
      ...currentState,
      tasks: currentState.tasks.map((task) =>
        task.id === currentTask.id ? { ...task, ...patch, updatedAt: timestamp } : task,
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

  function createFocusTask() {
    const trimmedName = newFocusTaskName.trim()
    if (!trimmedName) {
      return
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
    setNewFocusTaskName('')
  }

  function createMaintainTask() {
    const trimmedName = newMaintainTaskName.trim()
    if (!trimmedName) {
      return
    }

    const timestamp = new Date().toISOString()
    const newTask: Task = {
      id: createId('task'),
      name: trimmedName,
      createdAt: timestamp,
      updatedAt: timestamp,
    }

    setState((currentState) => ({
      ...currentState,
      tasks: [...currentState.tasks, newTask],
    }))
    setNewMaintainTaskName('')
  }

  function updateMaintainTask(taskId: string, name: string) {
    const timestamp = new Date().toISOString()
    setState((currentState) => ({
      ...currentState,
      tasks: currentState.tasks.map((task) =>
        task.id === taskId ? { ...task, name, updatedAt: timestamp } : task,
      ),
    }))
  }

  function deleteMaintainTask(taskId: string) {
    if (!window.confirm('确认删除这个继续维持任务吗？')) {
      return
    }

    setState((currentState) => ({
      ...currentState,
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

  function createStage() {
    if (!currentTask) {
      return
    }

    const trimmedTitle = newStageTitle.trim()
    if (!trimmedTitle) {
      return
    }

    const timestamp = new Date().toISOString()
    const newStage: Stage = {
      id: createId('stage'),
      taskId: currentTask.id,
      title: trimmedTitle,
      kind: settings.hierarchyMode === 'two_level' ? 'system' : 'user',
      active: currentTaskStages.length === 0,
      order: currentTaskStages.length + 1,
      createdAt: timestamp,
      updatedAt: timestamp,
    }

    setState((currentState) => {
      const nextStages = normalizeTaskStages(
        [...currentState.stages, newStage],
        currentTask.id,
        currentTask.activeStageId ?? newStage.id,
      )

      return {
        ...currentState,
        stages: nextStages,
        tasks: currentState.tasks.map((task) =>
          task.id === currentTask.id
            ? {
                ...task,
                activeStageId:
                  task.activeStageId ??
                  nextStages.find((stage) => stage.taskId === currentTask.id && stage.active)?.id,
                updatedAt: timestamp,
              }
            : task,
        ),
      }
    })
    setNewStageTitle('')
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

  function activateStage(stageId: string) {
    if (!currentTask) {
      return
    }

    const timestamp = new Date().toISOString()
    setState((currentState) => ({
      ...currentState,
      stages: normalizeTaskStages(currentState.stages, currentTask.id, stageId),
      tasks: currentState.tasks.map((task) =>
        task.id === currentTask.id ? { ...task, activeStageId: stageId, updatedAt: timestamp } : task,
      ),
    }))
  }

  function deleteStage(stageId: string) {
    if (!currentTask || currentTaskStages.length <= 1) {
      return
    }

    if (!window.confirm('确认删除这个阶段目标吗？其中的执行事项会一并移除。')) {
      return
    }

    const timestamp = new Date().toISOString()
    setState((currentState) => {
      const remainingStages = currentState.stages.filter((stage) => stage.id !== stageId)
      const nextStages = normalizeTaskStages(remainingStages, currentTask.id)
      const nextActiveStage = nextStages.find(
        (stage) => stage.taskId === currentTask.id && stage.active,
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
          task.id === currentTask.id
            ? { ...task, activeStageId: nextActiveStage?.id, updatedAt: timestamp }
            : task,
        ),
      }
    })
  }

  function addExecutionItem() {
    if (!currentTask || !currentStage) {
      return
    }

    const trimmedTitle = newExecutionItemTitle.trim()
    if (!trimmedTitle) {
      return
    }

    const timestamp = new Date().toISOString()
    const newItem: ExecutionItem = {
      id: createId('item'),
      taskId: currentTask.id,
      stageId: currentStage.id,
      title: trimmedTitle,
      isNow: currentStageItems.length === 0,
      order: currentStageItems.length + 1,
      createdAt: timestamp,
      updatedAt: timestamp,
    }

    setState((currentState) => ({
      ...currentState,
      executionItems: normalizeStageExecutionItems(
        [...currentState.executionItems, newItem],
        currentStage.id,
        nowItem?.id ?? newItem.id,
      ),
    }))
    setNewExecutionItemTitle('')
  }

  function updateExecutionItem(
    itemId: string,
    patch: Partial<Pick<ExecutionItem, 'title' | 'plannedAt'>>,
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
              plannedAt: patch.plannedAt?.trim() || undefined,
              updatedAt: timestamp,
            }
          : item,
      ),
    }))
  }

  function deleteExecutionItem(itemId: string) {
    if (!currentStage) {
      return
    }

    if (!window.confirm('确认删除这个执行事项吗？')) {
      return
    }

    const preferredNowItemId =
      currentStageItems.find((item) => item.isNow)?.id ?? currentStageItems[0]?.id

    setState((currentState) => ({
      ...currentState,
      executionItems: normalizeStageExecutionItems(
        currentState.executionItems.filter((item) => item.id !== itemId),
        currentStage.id,
        preferredNowItemId === itemId ? undefined : preferredNowItemId,
      ),
      progressLogs: clearExecutionItemReference(currentState.progressLogs, itemId),
    }))
  }

  function setNowExecutionItem(itemId: string) {
    if (!currentStage) {
      return
    }

    setState((currentState) => ({
      ...currentState,
      executionItems: normalizeStageExecutionItems(currentState.executionItems, currentStage.id, itemId),
    }))
  }

  function reorderExecutionItem(itemId: string, targetItemId: string) {
    if (!currentStage) {
      return
    }

    setState((currentState) => ({
      ...currentState,
      executionItems: reorderStageExecutionItem(
        currentState.executionItems,
        currentStage.id,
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
    currentTaskProgressCount,
    historyStats,
    weeklyStats,
    currentTaskProgressLogs,
    tasks,
    isThreeLevel,
    isProgressDialogOpen,
    isEditingProgress,
    progressDraft,
    newFocusTaskName,
    newMaintainTaskName,
    newStageTitle,
    newExecutionItemTitle,
    setNewFocusTaskName,
    setNewMaintainTaskName,
    setNewStageTitle,
    setNewExecutionItemTitle,
    openNewProgressEntry,
    openEditProgressEntry,
    cancelProgressEntry,
    updateProgressDraft,
    handleSubmitProgress,
    handleDeleteProgress,
    updateCurrentTask,
    activateTask,
    createFocusTask,
    createMaintainTask,
    updateMaintainTask,
    deleteMaintainTask,
    toggleMaintainTaskTouch,
    createStage,
    updateStage,
    activateStage,
    deleteStage,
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
