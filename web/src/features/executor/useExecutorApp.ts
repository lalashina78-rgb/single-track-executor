import { type FormEvent, useEffect, useState } from 'react'
import { createSeedState } from '@/features/executor/seed'
import {
  createProgressDraft,
  moveGoalAction,
  normalizeGoalActions,
} from '@/features/executor/logic'
import {
  createId,
  getActionsForGoal,
  getActiveMainGoal,
  getGoalProgressCount,
  getImmediateAction,
  getMaintainGoals,
  getProgressBreakdown,
  getProgressLogsForGoal,
  getWeeklyStats,
  loadExecutorState,
  resetExecutorState,
  saveExecutorState,
  sortLogsDescending,
} from '@/features/executor/store'
import type { ExecutorState, Goal, NextAction, ProgressLog } from '@/features/executor/types'
import type { ProgressDraft } from '@/features/executor/progressDraft'

export type Page = 'dashboard' | 'progress' | 'settings'

export function useExecutorApp() {
  const [state, setState] = useState<ExecutorState>(() => loadExecutorState())
  const [page, setPage] = useState<Page>('dashboard')
  const [isProgressDialogOpen, setIsProgressDialogOpen] = useState(false)
  const [editingLogId, setEditingLogId] = useState<string | null>(null)
  const [progressDraft, setProgressDraft] = useState<ProgressDraft>(() =>
    createProgressDraft(),
  )
  const [newMainGoalName, setNewMainGoalName] = useState('')
  const [newMaintainGoalName, setNewMaintainGoalName] = useState('')
  const [newActionTitle, setNewActionTitle] = useState('')

  useEffect(() => {
    saveExecutorState(state)
  }, [state])

  const mainGoal = getActiveMainGoal(state.goals)
  const maintainGoals = getMaintainGoals(state.goals)
  const mainGoalActions = getActionsForGoal(state.nextActions, mainGoal?.id)
  const immediateAction = getImmediateAction(state.nextActions, mainGoal?.id)
  const mainGoalProgressLogs = sortLogsDescending(
    getProgressLogsForGoal(state.progressLogs, mainGoal?.id),
  )
  const weeklyStats = getWeeklyStats(mainGoalProgressLogs)
  const mainGoalProgressCount = getGoalProgressCount(state.progressLogs, mainGoal?.id)
  const historyStats = getProgressBreakdown(mainGoalProgressLogs)
  const followUpActions = immediateAction
    ? mainGoalActions.filter((action) => action.id !== immediateAction.id)
    : mainGoalActions
  const activeMainGoals = state.goals.filter((goal) => goal.type === 'main')
  const isEditingProgress = editingLogId !== null

  function navigate(nextPage: Page) {
    setPage(nextPage)
  }

  function openNewProgressEntry(prefillNote?: string) {
    const nextDraft = createProgressDraft(immediateAction)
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

    if (!mainGoal) {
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
      const currentMainGoal = getActiveMainGoal(currentState.goals)
      let nextActions = currentState.nextActions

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
              goalId: currentMainGoal?.id ?? mainGoal.id,
              date: trimmedDate,
              note: trimmedNote,
              contextType: progressDraft.contextType,
              remark: progressDraft.remark.trim() || undefined,
              createdAt: timestamp,
              updatedAt: timestamp,
            },
            ...currentState.progressLogs,
          ]

      if (!editingLogId && progressDraft.completeImmediateAction && currentMainGoal) {
        const currentImmediateAction = getImmediateAction(
          currentState.nextActions,
          currentMainGoal.id,
        )

        if (currentImmediateAction) {
          nextActions = normalizeGoalActions(
            currentState.nextActions.filter(
              (action) => action.id !== currentImmediateAction.id,
            ),
            currentMainGoal.id,
          )
        }
      }

      return {
        ...currentState,
        nextActions,
        progressLogs: nextProgressLogs,
      }
    })

    setEditingLogId(null)
    setProgressDraft(createProgressDraft())
    setIsProgressDialogOpen(false)
  }

  function handleDeleteProgress(logId: string) {
    if (!window.confirm('确认删除这条推进记录吗？')) {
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

  function updateCurrentMainGoal(patch: Partial<Goal>) {
    if (!mainGoal) {
      return
    }

    const timestamp = new Date().toISOString()
    setState((currentState) => ({
      ...currentState,
      goals: currentState.goals.map((goal) =>
        goal.id === mainGoal.id ? { ...goal, ...patch, updatedAt: timestamp } : goal,
      ),
    }))
  }

  function activateMainGoal(goalId: string) {
    const timestamp = new Date().toISOString()
    setState((currentState) => ({
      ...currentState,
      goals: currentState.goals.map((goal) =>
        goal.type === 'main'
          ? { ...goal, active: goal.id === goalId, updatedAt: timestamp }
          : goal,
      ),
    }))
  }

  function createMainGoal() {
    const trimmedName = newMainGoalName.trim()
    if (!trimmedName) {
      return
    }

    const timestamp = new Date().toISOString()
    const newGoal: Goal = {
      id: createId('goal'),
      name: trimmedName,
      type: 'main',
      active: true,
      currentStage: '',
      createdAt: timestamp,
      updatedAt: timestamp,
    }

    setState((currentState) => ({
      ...currentState,
      goals: [
        ...currentState.goals.map((goal) =>
          goal.type === 'main' ? { ...goal, active: false, updatedAt: timestamp } : goal,
        ),
        newGoal,
      ],
    }))
    setNewMainGoalName('')
  }

  function createMaintainGoal() {
    const trimmedName = newMaintainGoalName.trim()
    if (!trimmedName) {
      return
    }

    const timestamp = new Date().toISOString()
    const newGoal: Goal = {
      id: createId('maintain'),
      name: trimmedName,
      type: 'maintain',
      active: false,
      createdAt: timestamp,
      updatedAt: timestamp,
    }

    setState((currentState) => ({
      ...currentState,
      goals: [...currentState.goals, newGoal],
    }))
    setNewMaintainGoalName('')
  }

  function updateMaintainGoal(goalId: string, name: string) {
    const timestamp = new Date().toISOString()
    setState((currentState) => ({
      ...currentState,
      goals: currentState.goals.map((goal) =>
        goal.id === goalId ? { ...goal, name, updatedAt: timestamp } : goal,
      ),
    }))
  }

  function deleteMaintainGoal(goalId: string) {
    if (!window.confirm('确认删除这个维持项吗？')) {
      return
    }

    setState((currentState) => ({
      ...currentState,
      goals: currentState.goals.filter((goal) => goal.id !== goalId),
    }))
  }

  function addAction() {
    if (!mainGoal) {
      return
    }

    const trimmedTitle = newActionTitle.trim()
    if (!trimmedTitle) {
      return
    }

    const timestamp = new Date().toISOString()
    const goalActions = getActionsForGoal(state.nextActions, mainGoal.id)
    const newAction: NextAction = {
      id: createId('action'),
      goalId: mainGoal.id,
      title: trimmedTitle,
      isDefault: goalActions.length === 0,
      order: goalActions.length + 1,
      createdAt: timestamp,
      updatedAt: timestamp,
    }

    setState((currentState) => ({
      ...currentState,
      nextActions: normalizeGoalActions(
        [...currentState.nextActions, newAction],
        mainGoal.id,
        goalActions.find((action) => action.isDefault)?.id ?? newAction.id,
      ),
    }))
    setNewActionTitle('')
  }

  function updateAction(actionId: string, title: string) {
    if (!mainGoal) {
      return
    }

    const trimmedTitle = title.trim()
    if (!trimmedTitle) {
      return
    }

    const timestamp = new Date().toISOString()
    setState((currentState) => ({
      ...currentState,
      nextActions: currentState.nextActions.map((action) =>
        action.id === actionId
          ? { ...action, title: trimmedTitle, updatedAt: timestamp }
          : action,
      ),
    }))
  }

  function deleteAction(actionId: string) {
    if (!mainGoal) {
      return
    }

    if (!window.confirm('确认删除这个下一步动作吗？')) {
      return
    }

    const defaultActionId =
      mainGoalActions.find((action) => action.isDefault)?.id ?? mainGoalActions[0]?.id

    setState((currentState) => ({
      ...currentState,
      nextActions: normalizeGoalActions(
        currentState.nextActions.filter((action) => action.id !== actionId),
        mainGoal.id,
        defaultActionId === actionId ? undefined : defaultActionId,
      ),
    }))
  }

  function setImmediateAction(actionId: string) {
    if (!mainGoal) {
      return
    }

    setState((currentState) => ({
      ...currentState,
      nextActions: normalizeGoalActions(currentState.nextActions, mainGoal.id, actionId),
    }))
  }

  function moveAction(actionId: string, direction: 'up' | 'down') {
    if (!mainGoal) {
      return
    }

    setState((currentState) => ({
      ...currentState,
      nextActions: moveGoalAction(currentState.nextActions, mainGoal.id, actionId, direction),
    }))
  }

  function handleResetSeedData() {
    if (!window.confirm('确认重置为 seed data 吗？当前本地数据会被覆盖。')) {
      return
    }

    const seedState = createSeedState()
    resetExecutorState()
    setState(seedState)
    setEditingLogId(null)
    setProgressDraft(
      createProgressDraft(
        getImmediateAction(seedState.nextActions, getActiveMainGoal(seedState.goals)?.id),
      ),
    )
    setIsProgressDialogOpen(false)
    setPage('dashboard')
  }

  return {
    page,
    navigate,
    mainGoal,
    maintainGoals,
    mainGoalActions,
    followUpActions,
    immediateAction,
    mainGoalProgressCount,
    historyStats,
    weeklyStats,
    mainGoalProgressLogs,
    activeMainGoals,
    isProgressDialogOpen,
    isEditingProgress,
    progressDraft,
    newMainGoalName,
    newMaintainGoalName,
    newActionTitle,
    setNewMainGoalName,
    setNewMaintainGoalName,
    setNewActionTitle,
    openNewProgressEntry,
    openEditProgressEntry,
    cancelProgressEntry,
    updateProgressDraft,
    handleSubmitProgress,
    handleDeleteProgress,
    updateCurrentMainGoal,
    activateMainGoal,
    createMainGoal,
    createMaintainGoal,
    updateMaintainGoal,
    deleteMaintainGoal,
    addAction,
    updateAction,
    deleteAction,
    setImmediateAction,
    moveAction,
    handleResetSeedData,
  }
}
