import { inferContextType } from '@/features/executor/store'
import type { NextAction } from '@/features/executor/types'
import type { ProgressDraft } from '@/features/executor/progressDraft'

export function getTodayDate() {
  const now = new Date()
  const year = now.getFullYear()
  const month = `${now.getMonth() + 1}`.padStart(2, '0')
  const day = `${now.getDate()}`.padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function createProgressDraft(immediateAction?: NextAction): ProgressDraft {
  const date = getTodayDate()

  return {
    note: immediateAction?.title ?? '',
    date,
    contextType: inferContextType(date),
    remark: '',
    completeImmediateAction: false,
  }
}

export function normalizeGoalActions(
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

export function moveGoalAction(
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
