import { type FormEvent, useEffect, useState } from 'react'
import { BookOpen, Leaf, PenSquare, Plus, RotateCcw, Settings2 } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { createSeedState } from '@/features/executor/seed'
import {
  createId,
  getActionsForGoal,
  getActiveMainGoal,
  getImmediateAction,
  getMaintainGoals,
  getWeeklyStats,
  inferContextType,
  loadExecutorState,
  resetExecutorState,
  saveExecutorState,
  sortLogsDescending,
} from '@/features/executor/store'
import type { ExecutorState, Goal, NextAction, ProgressLog } from '@/features/executor/types'
import { DashboardPage } from '@/features/executor/pages/DashboardPage'
import { ProgressPage, type ProgressDraft } from '@/features/executor/pages/ProgressPage'
import { SettingsPage } from '@/features/executor/pages/SettingsPage'
import { cn } from '@/lib/utils'

type Page = 'dashboard' | 'progress' | 'settings'

const navItems: Array<{
  key: Page
  label: string
  icon: typeof BookOpen
}> = [
  { key: 'dashboard', label: '学习日志', icon: BookOpen },
  { key: 'progress', label: '记录推进', icon: PenSquare },
  { key: 'settings', label: '设置', icon: Settings2 },
]

function getTodayDate() {
  const now = new Date()
  const year = now.getFullYear()
  const month = `${now.getMonth() + 1}`.padStart(2, '0')
  const day = `${now.getDate()}`.padStart(2, '0')
  return `${year}-${month}-${day}`
}

function createProgressDraft(immediateAction?: NextAction): ProgressDraft {
  const date = getTodayDate()

  return {
    note: immediateAction?.title ?? '',
    date,
    contextType: inferContextType(date),
    remark: '',
    completeImmediateAction: false,
  }
}

function normalizeGoalActions(
  nextActions: NextAction[],
  goalId: string,
  preferredDefaultId?: string,
) {
  const unrelatedActions = nextActions.filter((action) => action.goalId !== goalId)
  const goalActions = nextActions
    .filter((action) => action.goalId === goalId)
    .sort((left, right) => left.order - right.order)

  const fallbackDefaultId =
    preferredDefaultId && goalActions.some((action) => action.id === preferredDefaultId)
      ? preferredDefaultId
      : goalActions[0]?.id

  return [
    ...unrelatedActions,
    ...goalActions.map((action, index) => ({
      ...action,
      order: index + 1,
      isDefault: action.id === fallbackDefaultId,
    })),
  ]
}

function moveGoalAction(
  nextActions: NextAction[],
  goalId: string,
  actionId: string,
  direction: 'up' | 'down',
) {
  const unrelatedActions = nextActions.filter((action) => action.goalId !== goalId)
  const goalActions = nextActions
    .filter((action) => action.goalId === goalId)
    .sort((left, right) => left.order - right.order)
  const actionIndex = goalActions.findIndex((action) => action.id === actionId)

  if (actionIndex === -1) {
    return nextActions
  }

  const swapIndex = direction === 'up' ? actionIndex - 1 : actionIndex + 1
  if (swapIndex < 0 || swapIndex >= goalActions.length) {
    return nextActions
  }

  const reorderedActions = [...goalActions]
  const preservedDefaultId =
    reorderedActions.find((action) => action.isDefault)?.id ?? reorderedActions[0]?.id

  ;[reorderedActions[actionIndex], reorderedActions[swapIndex]] = [
    reorderedActions[swapIndex],
    reorderedActions[actionIndex],
  ]

  return [
    ...unrelatedActions,
    ...reorderedActions.map((action, index) => ({
      ...action,
      order: index + 1,
      isDefault: action.id === preservedDefaultId,
    })),
  ]
}

function App() {
  const [state, setState] = useState<ExecutorState>(() => loadExecutorState())
  const [page, setPage] = useState<Page>('dashboard')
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
  const weeklyStats = getWeeklyStats(state.progressLogs)
  const sortedLogs = sortLogsDescending(state.progressLogs)
  const activeMainGoals = state.goals.filter((goal) => goal.type === 'main')
  const isEditingProgress = editingLogId !== null

  function navigate(nextPage: Page) {
    if (nextPage === 'progress' && !isEditingProgress) {
      setProgressDraft(createProgressDraft(immediateAction))
    }

    setPage(nextPage)
  }

  function openNewProgressEntry(prefillNote?: string) {
    const nextDraft = createProgressDraft(immediateAction)
    if (prefillNote) {
      nextDraft.note = prefillNote
    }

    setEditingLogId(null)
    setProgressDraft(nextDraft)
    setPage('progress')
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
    setPage('progress')
  }

  function handleSubmitProgress(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!mainGoal) {
      return
    }

    const trimmedNote = progressDraft.note.trim()
    if (!trimmedNote) {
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
                  date: progressDraft.date,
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
              date: progressDraft.date,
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
    setProgressDraft(createProgressDraft(immediateAction))
    setPage('dashboard')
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
      setProgressDraft(createProgressDraft(immediateAction))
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

    const timestamp = new Date().toISOString()
    setState((currentState) => ({
      ...currentState,
      nextActions: currentState.nextActions.map((action) =>
        action.id === actionId ? { ...action, title, updatedAt: timestamp } : action,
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
    setPage('dashboard')
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute left-[-8rem] top-[-4rem] h-64 w-64 rounded-full bg-[radial-gradient(circle,_rgba(99,122,83,0.18),_rgba(99,122,83,0))]" />
        <div className="absolute right-[-6rem] top-24 h-72 w-72 rounded-full bg-[radial-gradient(circle,_rgba(192,112,64,0.16),_rgba(192,112,64,0))]" />
        <div className="absolute bottom-[-8rem] left-1/3 h-80 w-80 rounded-full bg-[radial-gradient(circle,_rgba(138,153,109,0.12),_rgba(138,153,109,0))]" />
      </div>

      <div className="relative mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
        <header className="mb-8 overflow-hidden rounded-[32px] border border-white/70 bg-white/75 p-5 shadow-[0_20px_80px_rgba(74,64,52,0.08)] backdrop-blur">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.28em] text-primary/60">
                <Leaf className="h-4 w-4" />
                单主线学习执行器
              </div>
              <div className="space-y-2">
                <h1 className="font-display text-3xl leading-tight text-balance sm:text-5xl">
                  把主线留在眼前，把推进留在今天。
                </h1>
                <p className="max-w-2xl text-sm leading-7 text-muted-foreground sm:text-base">
                  这是一个围绕单主线、立即行动和每周真实推进构建的学习日志。它不管理一切，只帮助你更稳定地向前。
                </p>
              </div>
            </div>

            <div className="grid gap-3 rounded-[28px] border border-primary/10 bg-[linear-gradient(135deg,rgba(250,248,243,0.9),rgba(247,241,232,0.78))] p-4 text-sm shadow-[inset_0_1px_0_rgba(255,255,255,0.7)] sm:min-w-[320px]">
              <div className="flex items-center justify-between text-xs uppercase tracking-[0.24em] text-primary/50">
                <span>当前聚焦</span>
                <span>{weeklyStats.totalCount} 次推进</span>
              </div>
              <div className="space-y-1">
                <p className="font-display text-2xl text-primary">
                  {mainGoal?.name ?? '还没有当前主线'}
                </p>
                <p className="text-sm text-muted-foreground">
                  {mainGoal?.currentStage?.trim()
                    ? mainGoal.currentStage
                    : '去设置页写下这一阶段要打到哪里。'}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant={weeklyStats.statusVariant}>{weeklyStats.statusText}</Badge>
                <Badge variant="outline" className="border-primary/15 bg-white/60 text-primary/70">
                  {immediateAction ? `立即行动：${immediateAction.title}` : '还没有立即行动'}
                </Badge>
              </div>
            </div>
          </div>
        </header>

        <div className="mb-8 flex flex-wrap items-center gap-3">
          {navItems.map((item) => {
            const Icon = item.icon

            return (
              <button
                key={item.key}
                className={cn(
                  'inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm transition',
                  page === item.key
                    ? 'border-primary/20 bg-primary text-primary-foreground shadow-[0_10px_30px_rgba(80,93,61,0.22)]'
                    : 'border-white/80 bg-white/70 text-muted-foreground hover:border-primary/20 hover:text-primary',
                )}
                onClick={() => navigate(item.key)}
                type="button"
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </button>
            )
          })}

          <div className="ml-auto flex flex-wrap items-center gap-2">
            <Button
              className="rounded-full bg-primary px-5"
              onClick={() => openNewProgressEntry()}
              type="button"
            >
              <Plus className="h-4 w-4" />
              记录本次推进
            </Button>
            <Button
              className="rounded-full border-primary/15 bg-white/75 text-primary hover:bg-white"
              onClick={handleResetSeedData}
              type="button"
              variant="outline"
            >
              <RotateCcw className="h-4 w-4" />
              重置 seed data
            </Button>
          </div>
        </div>

        {page === 'dashboard' && (
          <DashboardPage
            immediateAction={immediateAction}
            mainGoal={mainGoal}
            maintainGoals={maintainGoals}
            mainGoalActions={mainGoalActions}
            onEditProgress={openEditProgressEntry}
            onNavigateSettings={() => navigate('settings')}
            onOpenProgress={openNewProgressEntry}
            progressLogs={sortedLogs}
            weeklyStats={weeklyStats}
          />
        )}

        {page === 'progress' && (
          <ProgressPage
            draft={progressDraft}
            immediateAction={immediateAction}
            isEditing={isEditingProgress}
            mainGoal={mainGoal}
            onCancel={() => {
              setEditingLogId(null)
              setProgressDraft(createProgressDraft(immediateAction))
              setPage('dashboard')
            }}
            onChange={(patch) =>
              setProgressDraft((currentDraft) => ({ ...currentDraft, ...patch }))
            }
            onDeleteProgress={handleDeleteProgress}
            onEditProgress={openEditProgressEntry}
            onSubmit={handleSubmitProgress}
            progressLogs={sortedLogs}
          />
        )}

        {page === 'settings' && (
          <SettingsPage
            activeMainGoals={activeMainGoals}
            mainGoal={mainGoal}
            mainGoalActions={mainGoalActions}
            maintainGoals={maintainGoals}
            newActionTitle={newActionTitle}
            newMainGoalName={newMainGoalName}
            newMaintainGoalName={newMaintainGoalName}
            onActivateMainGoal={activateMainGoal}
            onAddAction={addAction}
            onCreateMainGoal={createMainGoal}
            onCreateMaintainGoal={createMaintainGoal}
            onDeleteAction={deleteAction}
            onDeleteMaintainGoal={deleteMaintainGoal}
            onMoveAction={moveAction}
            onSetImmediateAction={setImmediateAction}
            onSetNewActionTitle={setNewActionTitle}
            onSetNewMainGoalName={setNewMainGoalName}
            onSetNewMaintainGoalName={setNewMaintainGoalName}
            onUpdateAction={updateAction}
            onUpdateCurrentMainGoal={updateCurrentMainGoal}
            onUpdateMaintainGoal={updateMaintainGoal}
          />
        )}
      </div>
    </div>
  )
}

export default App
