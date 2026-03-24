import { inferContextType } from '@/features/executor/store'
import type { ExecutionItem, ProgressLog, Stage } from '@/features/executor/types'
import type { ProgressDraft } from '@/features/executor/progressDraft'

export function getTodayDate() {
  const now = new Date()
  const year = now.getFullYear()
  const month = `${now.getMonth() + 1}`.padStart(2, '0')
  const day = `${now.getDate()}`.padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function createProgressDraft(nowItem?: ExecutionItem): ProgressDraft {
  const date = getTodayDate()

  return {
    note: nowItem?.title ?? '',
    date,
    contextType: inferContextType(date),
    remark: '',
    completeImmediateAction: false,
  }
}

export function normalizeTaskStages(
  stages: Stage[],
  taskId: string,
  preferredActiveStageId?: string,
) {
  const unrelatedStages = stages.filter((stage) => stage.taskId !== taskId)
  const taskStages = stages
    .filter((stage) => stage.taskId === taskId)
    .sort((left, right) => left.order - right.order)

  const activeStageId =
    preferredActiveStageId && taskStages.some((stage) => stage.id === preferredActiveStageId)
      ? preferredActiveStageId
      : taskStages.find((stage) => stage.active)?.id ?? taskStages[0]?.id

  return [
    ...unrelatedStages,
    ...taskStages.map((stage, index) => ({
      ...stage,
      order: index + 1,
      active: stage.id === activeStageId,
    })),
  ]
}

export function reorderTaskStage(
  stages: Stage[],
  taskId: string,
  sourceStageId: string,
  targetStageId: string,
) {
  if (sourceStageId === targetStageId) {
    return stages
  }

  const taskStages = stages
    .filter((stage) => stage.taskId === taskId)
    .sort((left, right) => left.order - right.order)
  const sourceIndex = taskStages.findIndex((stage) => stage.id === sourceStageId)
  const targetIndex = taskStages.findIndex((stage) => stage.id === targetStageId)

  if (sourceIndex === -1 || targetIndex === -1) {
    return stages
  }

  const reorderedStages = [...taskStages]
  const [sourceStage] = reorderedStages.splice(sourceIndex, 1)
  const nextTargetIndex = reorderedStages.findIndex((stage) => stage.id === targetStageId)
  reorderedStages.splice(nextTargetIndex, 0, sourceStage)

  const unrelatedStages = stages.filter((stage) => stage.taskId !== taskId)
  const activeStageId = reorderedStages.find((stage) => stage.active)?.id ?? reorderedStages[0]?.id

  return normalizeTaskStages(
    [...unrelatedStages, ...reorderedStages.map((stage, index) => ({ ...stage, order: index + 1 }))],
    taskId,
    activeStageId,
  )
}

export function normalizeStageExecutionItems(
  executionItems: ExecutionItem[],
  stageId: string,
  preferredNowItemId?: string,
) {
  const unrelatedItems = executionItems.filter((item) => item.stageId !== stageId)
  const stageItems = executionItems
    .filter((item) => item.stageId === stageId)
    .sort((left, right) => left.order - right.order)

  const nowItemId =
    preferredNowItemId && stageItems.some((item) => item.id === preferredNowItemId)
      ? preferredNowItemId
      : stageItems.find((item) => item.isNow)?.id ?? stageItems[0]?.id

  const sortedStageItems = [...stageItems].sort((left, right) => {
    const leftIsNow = left.id === nowItemId
    const rightIsNow = right.id === nowItemId

    if (leftIsNow && !rightIsNow) {
      return -1
    }

    if (!leftIsNow && rightIsNow) {
      return 1
    }

    return left.order - right.order
  })

  return [
    ...unrelatedItems,
    ...sortedStageItems.map((item, index) => ({
      ...item,
      order: index + 1,
      isNow: item.id === nowItemId,
    })),
  ]
}

export function reorderStageExecutionItem(
  executionItems: ExecutionItem[],
  stageId: string,
  sourceItemId: string,
  targetItemId: string,
) {
  if (sourceItemId === targetItemId) {
    return executionItems
  }

  const stageItems = executionItems
    .filter((item) => item.stageId === stageId)
    .sort((left, right) => left.order - right.order)
  const sourceIndex = stageItems.findIndex((item) => item.id === sourceItemId)
  const targetIndex = stageItems.findIndex((item) => item.id === targetItemId)

  if (sourceIndex === -1 || targetIndex === -1) {
    return executionItems
  }

  const reorderedItems = [...stageItems]
  const [sourceItem] = reorderedItems.splice(sourceIndex, 1)
  const nextTargetIndex = reorderedItems.findIndex((item) => item.id === targetItemId)
  reorderedItems.splice(nextTargetIndex, 0, sourceItem)

  const nowItemId = reorderedItems.find((item) => item.isNow)?.id ?? reorderedItems[0]?.id
  const unrelatedItems = executionItems.filter((item) => item.stageId !== stageId)

  return normalizeStageExecutionItems(
    [...unrelatedItems, ...reorderedItems.map((item, index) => ({ ...item, order: index + 1 }))],
    stageId,
    nowItemId,
  )
}

export function clearExecutionItemReference(progressLogs: ProgressLog[], executionItemId: string) {
  return progressLogs.map((log) =>
    log.executionItemId === executionItemId ? { ...log, executionItemId: undefined } : log,
  )
}
