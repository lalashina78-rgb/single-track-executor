import { type ButtonHTMLAttributes, type KeyboardEvent, useEffect, useRef, useState } from 'react'
import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core'
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import {
  AlertTriangle,
  CheckCircle2,
  Circle,
  Download,
  GripVertical,
  Layers3,
  PackageOpen,
  PencilLine,
  Plus,
  RotateCcw,
  Trash2,
  Upload,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import {
  getActiveStage,
  getExecutionItemsForStage,
  getNowItem,
  getProgressLogsForTask,
  getStagesForTask,
  LABEL_PRESETS,
} from '@/features/executor/store'
import type {
  ExecutionItem,
  HierarchyMode,
  LabelPresetId,
  ProgressLog,
  Stage,
  Task,
  WorkspaceSettings,
} from '@/features/executor/types'
import { cn } from '@/lib/utils'
import { EmptyHint } from '../components/EmptyHint'
import { Field, FieldLabel, inputClassName } from '../components/form'

interface SettingsPageProps {
  settings: WorkspaceSettings
  isThreeLevel: boolean
  currentTask?: Task
  tasks: Task[]
  stages: Stage[]
  executionItems: ExecutionItem[]
  progressLogs: ProgressLog[]
  onUpdateTask: (taskId: string, patch: Partial<Task>) => void
  onActivateTask: (taskId: string) => void
  onCreateTask: (name: string) => string | undefined
  onDeleteTask: (taskId: string) => void
  onCreateStage: (taskId: string, title: string) => void
  onUpdateStage: (stageId: string, title: string) => void
  onActivateStage: (taskId: string, stageId: string) => void
  onDeleteStage: (taskId: string, stageId: string) => void
  onReorderStage: (taskId: string, stageId: string, targetStageId: string) => void
  onAddExecutionItem: (taskId: string, stageId: string, title: string) => void
  onUpdateExecutionItem: (
    itemId: string,
    patch: Partial<Pick<ExecutionItem, 'title' | 'remark'>>,
  ) => void
  onDeleteExecutionItem: (stageId: string, itemId: string) => void
  onSetNowExecutionItem: (stageId: string, itemId: string) => void
  onReorderExecutionItem: (stageId: string, itemId: string, targetItemId: string) => void
  onSetHierarchyMode: (mode: HierarchyMode) => void
  onApplyLabelPreset: (labelPresetId: Exclude<LabelPresetId, 'custom'>) => void
  onUpdateLabel: (field: 'taskLabel' | 'stageLabel' | 'itemLabel', value: string) => void
  onExportBackup: () => void
  onImportBackup: (file: File | null) => Promise<void>
  onClearData: () => void
  onResetSeedData: () => void
}

interface TaskSummary {
  stageCount: number
  itemCount: number
  progressCount: number
  activeStage?: Stage
  nowItem?: ExecutionItem
}

function handleEditInputKeyDown(event: KeyboardEvent<HTMLInputElement>) {
  if (event.key !== 'Enter' || event.nativeEvent.isComposing) {
    return
  }

  event.preventDefault()
  event.currentTarget.blur()
}

function summarizeTask(
  task: Task | undefined,
  stages: Stage[],
  executionItems: ExecutionItem[],
  progressLogs: ProgressLog[],
) {
  if (!task) {
    return {
      stageCount: 0,
      itemCount: 0,
      progressCount: 0,
      activeStage: undefined,
      nowItem: undefined,
    } satisfies TaskSummary
  }

  const taskStages = getStagesForTask(stages, task.id)
  const activeStage = getActiveStage(stages, task.id, task.activeStageId)
  const itemCount = executionItems.filter((item) => item.taskId === task.id).length
  const nowItem = getNowItem(executionItems, task.id, activeStage?.id)

  return {
    stageCount: taskStages.length,
    itemCount,
    progressCount: getProgressLogsForTask(progressLogs, task.id).length,
    activeStage,
    nowItem,
  } satisfies TaskSummary
}

export function SettingsPage({
  settings,
  isThreeLevel,
  currentTask,
  tasks,
  stages,
  executionItems,
  progressLogs,
  onUpdateTask,
  onActivateTask,
  onCreateTask,
  onDeleteTask,
  onCreateStage,
  onUpdateStage,
  onActivateStage,
  onDeleteStage,
  onReorderStage,
  onAddExecutionItem,
  onUpdateExecutionItem,
  onDeleteExecutionItem,
  onSetNowExecutionItem,
  onReorderExecutionItem,
  onSetHierarchyMode,
  onApplyLabelPreset,
  onUpdateLabel,
  onExportBackup,
  onImportBackup,
  onClearData,
  onResetSeedData,
}: SettingsPageProps) {
  const importInputRef = useRef<HTMLInputElement | null>(null)
  const [isEditorOpen, setIsEditorOpen] = useState(false)
  const [editorTaskId, setEditorTaskId] = useState<string | undefined>(currentTask?.id)
  const [selectedStageId, setSelectedStageId] = useState<string | undefined>(currentTask?.activeStageId)
  const [newTaskName, setNewTaskName] = useState('')
  const [newStageTitle, setNewStageTitle] = useState('')
  const [newExecutionItemTitle, setNewExecutionItemTitle] = useState('')

  const editorTask = tasks.find((task) => task.id === editorTaskId)
  const editorTaskStages = getStagesForTask(stages, editorTask?.id)
  const fallbackSelectedStageId =
    editorTaskStages.find((stage) => stage.id === editorTask?.activeStageId)?.id ??
    editorTaskStages[0]?.id

  useEffect(() => {
    if (!editorTaskId || !tasks.some((task) => task.id === editorTaskId)) {
      if (isEditorOpen) {
        setIsEditorOpen(false)
      }
      setEditorTaskId(undefined)
      setSelectedStageId(undefined)
    }
  }, [editorTaskId, isEditorOpen, tasks])

  useEffect(() => {
    if (!editorTask) {
      setSelectedStageId(undefined)
      return
    }

    if (selectedStageId && editorTaskStages.some((stage) => stage.id === selectedStageId)) {
      return
    }

    setSelectedStageId(fallbackSelectedStageId)
  }, [editorTask, editorTaskStages, fallbackSelectedStageId, selectedStageId])

  const selectedStage =
    editorTaskStages.find((stage) => stage.id === selectedStageId) ?? editorTaskStages[0]
  const selectedStageItems = getExecutionItemsForStage(
    executionItems,
    editorTask?.id,
    selectedStage?.id,
  )
  const selectedNowItem = getNowItem(executionItems, editorTask?.id, selectedStage?.id)
  const followUpItems = selectedNowItem
    ? selectedStageItems.filter((item) => item.id !== selectedNowItem.id)
    : selectedStageItems
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  )

  function openTaskEditor(taskId: string) {
    setEditorTaskId(taskId)
    setIsEditorOpen(true)
  }

  function handleCreateTask() {
    const nextTaskId = onCreateTask(newTaskName)
    if (!nextTaskId) {
      return
    }

    setNewTaskName('')
    setEditorTaskId(nextTaskId)
    setSelectedStageId(undefined)
    setIsEditorOpen(true)
  }

  function handleCreateStage() {
    if (!editorTask) {
      return
    }

    onCreateStage(editorTask.id, newStageTitle)
    setNewStageTitle('')
  }

  function handleCreateExecutionItem() {
    if (!editorTask || !selectedStage) {
      return
    }

    onAddExecutionItem(editorTask.id, selectedStage.id, newExecutionItemTitle)
    setNewExecutionItemTitle('')
  }

  function handleDeleteStage(taskId: string, stageId: string) {
    if (!window.confirm('确认删除这个阶段目标吗？其中的执行事项会一并移除。')) {
      return
    }

    onDeleteStage(taskId, stageId)
  }

  function handleCreateInputKeyDown(
    event: KeyboardEvent<HTMLInputElement>,
    action: () => void,
    disabled = false,
  ) {
    if (event.key !== 'Enter' || event.nativeEvent.isComposing || disabled) {
      return
    }

    event.preventDefault()
    action()
  }

  function handleExecutionItemDragEnd(event: DragEndEvent) {
    const { active, over } = event
    if (!selectedStage || !over || active.id === over.id) {
      return
    }

    const sourceId = String(active.id)
    const targetId = String(over.id)
    const sourceIndex = followUpItems.findIndex((item) => item.id === sourceId)
    const targetIndex = followUpItems.findIndex((item) => item.id === targetId)
    if (sourceIndex === -1 || targetIndex === -1) {
      return
    }

    const reorderedItems = arrayMove(followUpItems, sourceIndex, targetIndex)
    const movingItemId = reorderedItems[targetIndex]?.id
    const anchorItemId =
      targetIndex + 1 < reorderedItems.length
        ? reorderedItems[targetIndex + 1].id
        : reorderedItems[targetIndex - 1]?.id

    if (!movingItemId || !anchorItemId) {
      return
    }

    onReorderExecutionItem(selectedStage.id, movingItemId, anchorItemId)
  }

  function handleStageDragEnd(event: DragEndEvent) {
    if (!editorTask) {
      return
    }

    const { active, over } = event
    if (!over || active.id === over.id) {
      return
    }

    onReorderStage(editorTask.id, String(active.id), String(over.id))
  }

  return (
    <>
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.3fr)_minmax(320px,0.7fr)]">
        <div className="space-y-6">
          <Card className="rounded-[30px] border-white/70 bg-white/84 shadow-[0_18px_60px_rgba(74,64,52,0.08)]">
            <CardHeader className="space-y-2 pb-4">
              <div className="flex items-center gap-2 text-primary/75">
                <PackageOpen className="h-4 w-4" />
                <CardTitle className="text-[22px] text-primary">任务管理</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {tasks.length > 0 ? (
                <div className="grid gap-4 md:grid-cols-2">
                  {tasks.map((task) => (
                    <TaskOverviewCard
                      currentTaskId={currentTask?.id}
                      executionItems={executionItems}
                      isThreeLevel={isThreeLevel}
                      onActivateTask={onActivateTask}
                      onDeleteTask={onDeleteTask}
                      onOpenEditor={openTaskEditor}
                      onUpdateTask={onUpdateTask}
                      progressLogs={progressLogs}
                      settings={settings}
                      stages={stages}
                      task={task}
                      key={task.id}
                    />
                  ))}
                </div>
              ) : (
                <EmptyHint description={`还没有任何${settings.taskLabel}。先在下方建一个，系统会直接把它推成当前任务。`} />
              )}

              <section className="rounded-[24px] border border-dashed border-primary/20 bg-[#fbf7ef] p-4 sm:p-5">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                  <Input
                    className={cn(inputClassName, 'bg-white')}
                    onChange={(event) => setNewTaskName(event.target.value)}
                    onKeyDown={(event) => handleCreateInputKeyDown(event, handleCreateTask)}
                    placeholder={`新增一个${settings.taskLabel}，创建后立即进入结构编辑`}
                    value={newTaskName}
                  />
                  <Button className="rounded-full px-5" onClick={handleCreateTask} type="button">
                    <Plus className="h-4 w-4" />
                    新建并编辑
                  </Button>
                </div>
              </section>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6 xl:sticky xl:top-6 xl:self-start">
          <Card className="rounded-[28px] border-white/70 bg-white/84 shadow-[0_18px_60px_rgba(74,64,52,0.08)]">
            <CardHeader className="space-y-2 pb-4">
              <div className="flex items-center gap-2 text-primary/75">
                <Layers3 className="h-4 w-4" />
                <CardTitle className="text-[22px] text-primary">全局配置</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              <Field>
                <FieldLabel>结构模式</FieldLabel>
                <div className="grid gap-3 sm:grid-cols-2">
                  <ModeCard
                    active={settings.hierarchyMode === 'two_level'}
                    description="用隐藏阶段承接事项，任务结构更短。"
                    onClick={() => onSetHierarchyMode('two_level')}
                    title="简洁模式"
                  />
                  <ModeCard
                    active={settings.hierarchyMode === 'three_level'}
                    description="保留阶段层，适合主线跨度更长的任务。"
                    onClick={() => onSetHierarchyMode('three_level')}
                    title="展开模式"
                  />
                </div>
              </Field>

              <Field>
                <FieldLabel>术语预设</FieldLabel>
                <div className="flex flex-wrap gap-3">
                  {LABEL_PRESETS.map((preset) => (
                    <Button
                      className="rounded-full"
                      key={preset.id}
                      onClick={() => onApplyLabelPreset(preset.id)}
                      type="button"
                      variant={settings.labelPresetId === preset.id ? 'default' : 'outline'}
                    >
                      {`${preset.taskLabel} / ${preset.stageLabel} / ${preset.itemLabel}`}
                    </Button>
                  ))}
                  {settings.labelPresetId === 'custom' && (
                    <Badge className="rounded-full px-3 py-2" variant="outline">
                      当前为自定义
                    </Badge>
                  )}
                </div>
              </Field>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field>
                  <FieldLabel>顶层名称</FieldLabel>
                  <Input
                    className={inputClassName}
                    onChange={(event) => onUpdateLabel('taskLabel', event.target.value)}
                    onKeyDown={handleEditInputKeyDown}
                    value={settings.taskLabel}
                  />
                </Field>
                {isThreeLevel && (
                  <Field>
                    <FieldLabel>中层名称</FieldLabel>
                    <Input
                      className={inputClassName}
                      onChange={(event) => onUpdateLabel('stageLabel', event.target.value)}
                      onKeyDown={handleEditInputKeyDown}
                      value={settings.stageLabel}
                    />
                  </Field>
                )}
                <div className={cn(isThreeLevel && 'sm:col-span-2')}>
                  <Field>
                    <FieldLabel>底层名称</FieldLabel>
                    <Input
                      className={inputClassName}
                      onChange={(event) => onUpdateLabel('itemLabel', event.target.value)}
                      onKeyDown={handleEditInputKeyDown}
                      value={settings.itemLabel}
                    />
                  </Field>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="rounded-[28px] border-[#d8b8a8] bg-[linear-gradient(180deg,rgba(255,248,244,0.96),rgba(252,244,239,0.9))] shadow-[0_18px_60px_rgba(122,78,57,0.08)]">
            <CardHeader className="space-y-2 pb-4">
              <div className="flex items-center gap-2 text-[#8c5a46]">
                <AlertTriangle className="h-4 w-4" />
                <CardTitle className="text-[22px] text-[#8c5a46]">数据与恢复</CardTitle>
              </div>
              <p className="text-sm leading-7 text-[#8f6f62]">
                导入、导出和重置都留在主页面，编辑结构时不会被这些全局动作打断。
              </p>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="rounded-[22px] border border-[#e3c8bb] bg-white/70 p-4">
                <p className="text-sm font-medium text-[#8c5a46]">推荐动作</p>
                <p className="mt-2 text-sm leading-7 text-[#7e6155]">
                  改较大结构前先导出一份备份。导入用于恢复状态，重置 seed data 只用于回到演示版本。
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <Button
                  className="rounded-full border-[#d8b8a8] bg-white/80 text-[#8c5a46] hover:bg-white"
                  onClick={onExportBackup}
                  type="button"
                  variant="outline"
                >
                  <Download className="h-4 w-4" />
                  导出备份
                </Button>
                <Button
                  className="rounded-full border-[#d8b8a8] bg-white/80 text-[#8c5a46] hover:bg-white"
                  onClick={() => importInputRef.current?.click()}
                  type="button"
                  variant="outline"
                >
                  <Upload className="h-4 w-4" />
                  导入备份
                </Button>
                <input
                  accept="application/json,.json"
                  className="hidden"
                  onChange={async (event) => {
                    const file = event.target.files?.[0] ?? null
                    await onImportBackup(file)
                    event.currentTarget.value = ''
                  }}
                  ref={importInputRef}
                  type="file"
                />
                <Button
                  className="rounded-full border-[#d8b8a8] bg-white/80 text-[#8c5a46] hover:bg-white"
                  onClick={onResetSeedData}
                  type="button"
                  variant="outline"
                >
                  <RotateCcw className="h-4 w-4" />
                  重置 seed data
                </Button>
              </div>

              <div className="rounded-[22px] border border-dashed border-[#d8b8a8] bg-white/60 p-4">
                <p className="text-sm font-medium text-[#8c5a46]">危险操作</p>
                <p className="mt-2 text-sm leading-7 text-[#7e6155]">
                  清空数据会删除全部记录且不可撤销，只在你确定要完全重来时使用。
                </p>
                <Button
                  className="mt-4 rounded-full border-[#d8b8a8] bg-white/80 text-[#8c5a46] hover:bg-white"
                  onClick={onClearData}
                  type="button"
                  variant="outline"
                >
                  <Trash2 className="h-4 w-4" />
                  清空数据
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      <Dialog onOpenChange={setIsEditorOpen} open={isEditorOpen}>
        <DialogContent className="h-[94vh] max-w-6xl overflow-hidden" showCloseButton>
          <div className="grid h-full min-h-0 gap-0 xl:grid-cols-[300px_minmax(0,1fr)]">
            <div className="flex min-h-0 flex-col border-b border-border/60 bg-[#f7f1e7] xl:border-b-0 xl:border-r">
              <DialogHeader className="space-y-3 p-5 sm:p-6">
                <DialogTitle className="font-display text-2xl text-primary">
                  {editorTask?.name ?? '任务结构'}
                </DialogTitle>
              </DialogHeader>

              <div className="min-h-0 space-y-4 overflow-y-auto px-5 pb-5 sm:px-6 sm:pb-6">
                {editorTask ? (
                  <div className="space-y-3">
                    {editorTaskStages.length > 0 ? (
                      <DndContext
                        collisionDetection={closestCenter}
                        onDragEnd={handleStageDragEnd}
                        sensors={sensors}
                      >
                        <SortableContext
                          items={editorTaskStages.map((stage) => stage.id)}
                          strategy={verticalListSortingStrategy}
                        >
                          <div className="space-y-3">
                            {editorTaskStages.map((stage) => (
                              <SortableStageCard
                                isSelected={stage.id === selectedStage?.id}
                                isThreeLevel={isThreeLevel}
                                onActivateStage={() => onActivateStage(editorTask.id, stage.id)}
                                onDeleteStage={() => handleDeleteStage(editorTask.id, stage.id)}
                                onSelectStage={() => setSelectedStageId(stage.id)}
                                onUpdateStage={(title) => onUpdateStage(stage.id, title)}
                                settings={settings}
                                stage={stage}
                                totalStageCount={editorTaskStages.length}
                                key={stage.id}
                              />
                            ))}
                          </div>
                        </SortableContext>
                      </DndContext>
                    ) : (
                      <EmptyHint description={`这个${settings.taskLabel}还没建立${settings.stageLabel}，先在下方加一个。`} />
                    )}

                    <section className="rounded-[20px] border border-dashed border-primary/20 bg-white/70 p-4">
                      <div className="flex flex-col gap-3">
                        <Input
                          className={cn(inputClassName, 'bg-white')}
                          disabled={!isThreeLevel && editorTaskStages.length > 0}
                          onChange={(event) => setNewStageTitle(event.target.value)}
                          onKeyDown={(event) =>
                            handleCreateInputKeyDown(
                              event,
                              handleCreateStage,
                              !isThreeLevel && editorTaskStages.length > 0,
                            )
                          }
                          placeholder={
                            isThreeLevel
                              ? `新增一个${settings.stageLabel}`
                              : editorTaskStages.length > 0
                                ? '简洁模式下只保留一个系统阶段'
                                : '创建承接执行事项的系统阶段'
                          }
                          value={newStageTitle}
                        />
                        <Button
                          className="rounded-full"
                          disabled={!isThreeLevel && editorTaskStages.length > 0}
                          onClick={handleCreateStage}
                          type="button"
                          variant="outline"
                        >
                          <Plus className="h-4 w-4" />
                          {isThreeLevel ? `新增${settings.stageLabel}` : '建立承接层'}
                        </Button>
                      </div>
                    </section>
                  </div>
                ) : (
                  <EmptyHint description={`还没有选中任何${settings.taskLabel}。`} />
                )}
              </div>
            </div>

            <div className="flex min-h-0 flex-col bg-white">
              <div className="border-b border-border/60 px-5 py-5 sm:px-6">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                  <div className="space-y-1">
                    <h3 className="text-2xl font-semibold text-primary">
                      {selectedStage?.title ?? `先选一个${settings.stageLabel}`}
                    </h3>
                  </div>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6">
                {editorTask && selectedStage ? (
                  <div className="space-y-5">
                    {selectedNowItem ? (
                      <section className="space-y-3">
                        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary/56">
                          当前事项
                        </p>
                        <ExecutionItemCard
                          item={selectedNowItem}
                          onDeleteItem={(itemId) => onDeleteExecutionItem(selectedStage.id, itemId)}
                          onUpdateItem={onUpdateExecutionItem}
                          positionLabel="01"
                          tone="current"
                        />
                      </section>
                    ) : null}

                    <section className="space-y-3">
                      <div className="flex items-center justify-between gap-3">
                        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary/56">
                          后续事项
                        </p>
                        <Badge variant="outline">{`${followUpItems.length} 条待接续`}</Badge>
                      </div>
                      {followUpItems.length > 0 ? (
                        <DndContext
                          collisionDetection={closestCenter}
                          onDragEnd={handleExecutionItemDragEnd}
                          sensors={sensors}
                        >
                          <SortableContext
                            items={followUpItems.map((item) => item.id)}
                            strategy={verticalListSortingStrategy}
                          >
                            <div className="space-y-3">
                              {followUpItems.map((item, index) => (
                                <SortableExecutionItemCard
                                  item={item}
                                  key={item.id}
                                  onDeleteItem={(itemId) =>
                                    onDeleteExecutionItem(selectedStage.id, itemId)
                                  }
                                  onSetNowItem={(itemId) =>
                                    onSetNowExecutionItem(selectedStage.id, itemId)
                                  }
                                  onUpdateItem={onUpdateExecutionItem}
                                  positionLabel={`${index + 2}`.padStart(2, '0')}
                                />
                              ))}
                            </div>
                          </SortableContext>
                        </DndContext>
                      ) : null}
                    </section>

                    <section className="rounded-[22px] border border-dashed border-primary/20 bg-[#f7f2e8] p-4">
                      <div className="flex flex-col gap-3 sm:flex-row">
                        <Input
                          className={cn(inputClassName, 'bg-white')}
                          onChange={(event) => setNewExecutionItemTitle(event.target.value)}
                          onKeyDown={(event) =>
                            handleCreateInputKeyDown(event, handleCreateExecutionItem)
                          }
                          placeholder={`新增一条${settings.itemLabel}`}
                          value={newExecutionItemTitle}
                        />
                        <Button className="rounded-full" onClick={handleCreateExecutionItem} type="button">
                          <Plus className="h-4 w-4" />
                          添加事项
                        </Button>
                      </div>
                    </section>
                  </div>
                ) : (
                  <EmptyHint
                    description={
                      editorTask
                        ? `这个${settings.taskLabel}还没有可编辑的${settings.stageLabel}。先在左侧创建一个。`
                        : '先从主页面选择一个任务，再进入结构编辑。'
                    }
                  />
                )}
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}

function TaskOverviewCard({
  task,
  currentTaskId,
  stages,
  executionItems,
  progressLogs,
  settings,
  isThreeLevel,
  onUpdateTask,
  onOpenEditor,
  onActivateTask,
  onDeleteTask,
}: {
  task: Task
  currentTaskId?: string
  stages: Stage[]
  executionItems: ExecutionItem[]
  progressLogs: ProgressLog[]
  settings: WorkspaceSettings
  isThreeLevel: boolean
  onUpdateTask: (taskId: string, patch: Partial<Task>) => void
  onOpenEditor: (taskId: string) => void
  onActivateTask: (taskId: string) => void
  onDeleteTask: (taskId: string) => void
}) {
  const summary = summarizeTask(task, stages, executionItems, progressLogs)
  const isCurrent = task.id === currentTaskId

  return (
    <div
      className={cn(
        'rounded-[26px] border p-4 shadow-[0_14px_34px_rgba(74,64,52,0.06)] transition',
        isCurrent
          ? 'border-primary/18 bg-[linear-gradient(180deg,rgba(245,249,238,0.95),rgba(240,246,231,0.88))]'
          : 'border-border/70 bg-[#fdfcf8]',
      )}
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-2">
            <Input
              className={cn(
                inputClassName,
                'h-auto border-0 bg-transparent px-0 py-0 text-base font-semibold shadow-none focus-visible:ring-0',
              )}
              onChange={(event) => onUpdateTask(task.id, { name: event.target.value })}
              onKeyDown={handleEditInputKeyDown}
              value={task.name}
            />
          </div>
          <Button
            className="rounded-full"
            onClick={() => onDeleteTask(task.id)}
            size="icon"
            type="button"
            variant="ghost"
          >
            <Trash2 className="h-4 w-4" />
            <span className="sr-only">删除任务</span>
          </Button>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <MiniMeta
            label={isThreeLevel ? settings.stageLabel : '承接层'}
            value={`${summary.stageCount} 个`}
          />
          <MiniMeta
            label={settings.itemLabel}
            value={`${summary.itemCount} 条`}
          />
          <MiniMeta
            label="进展记录"
            value={`${summary.progressCount} 条`}
          />
        </div>

        <div className="flex flex-wrap gap-2">
          <Button className="rounded-full" onClick={() => onOpenEditor(task.id)} type="button">
            <PencilLine className="h-4 w-4" />
            编辑结构
          </Button>
          {!isCurrent && (
            <Button
              className="rounded-full"
              onClick={() => onActivateTask(task.id)}
              type="button"
              variant="outline"
            >
              设为当前
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}

function MiniMeta({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[20px] border border-white/80 bg-white/78 px-3 py-3">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary/56">{label}</p>
      <p className="mt-2 text-sm leading-6 text-primary">{value}</p>
    </div>
  )
}

function ModeCard({
  title,
  description,
  active,
  onClick,
}: {
  title: string
  description: string
  active: boolean
  onClick: () => void
}) {
  return (
    <button
      className={cn(
        'rounded-[22px] border px-4 py-4 text-left transition',
        active
          ? 'border-primary/20 bg-primary text-primary-foreground shadow-[0_10px_30px_rgba(80,93,61,0.16)]'
          : 'border-border/70 bg-[#fdfcf8] text-primary hover:border-primary/20',
      )}
      onClick={onClick}
      type="button"
    >
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-semibold">{title}</p>
        {active ? <CheckCircle2 className="h-4 w-4" /> : <Circle className="h-4 w-4" />}
      </div>
      <p
        className={cn(
          'mt-2 text-sm leading-6',
          active ? 'text-primary-foreground/86' : 'text-muted-foreground',
        )}
      >
        {description}
      </p>
    </button>
  )
}

function StageCard({
  stage,
  settings,
  isThreeLevel,
  isSelected,
  totalStageCount,
  onSelectStage,
  onUpdateStage,
  onActivateStage,
  onDeleteStage,
  dragHandleProps,
}: {
  stage: Stage
  settings: WorkspaceSettings
  isThreeLevel: boolean
  isSelected: boolean
  totalStageCount: number
  onSelectStage: () => void
  onUpdateStage: (title: string) => void
  onActivateStage: () => void
  onDeleteStage: () => void
  dragHandleProps?: ButtonHTMLAttributes<HTMLButtonElement>
}) {
  return (
    <div
      onClick={onSelectStage}
      className={cn(
        'cursor-pointer rounded-[22px] border p-4 transition',
        isSelected
          ? 'border-primary/24 bg-[#f4f8ed] shadow-[0_14px_30px_rgba(74,64,52,0.08)] ring-1 ring-primary/14'
          : 'border-white/70 bg-white/70 hover:border-primary/14',
      )}
    >
      <div className="flex flex-wrap items-center gap-2">
        {stage.active && <Badge variant="success">{`当前${settings.stageLabel}`}</Badge>}
      </div>

      <div className="mt-3 space-y-3">
        <Input
          className={cn(inputClassName, 'bg-white')}
          disabled={!isThreeLevel && totalStageCount > 0}
          onPointerDown={(event) => event.stopPropagation()}
          onClick={(event) => event.stopPropagation()}
          onChange={(event) => onUpdateStage(event.target.value)}
          onKeyDown={handleEditInputKeyDown}
          onFocus={onSelectStage}
          value={stage.title}
        />
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-2">
          {!stage.active && isThreeLevel && (
            <Button className="rounded-full" onClick={(event) => {
              event.stopPropagation()
              onActivateStage()
            }} size="sm" type="button" variant="outline">
              设为当前
            </Button>
          )}
          {isThreeLevel && (
            <Button
              className="rounded-full"
              disabled={totalStageCount <= 1}
              onClick={(event) => {
                event.stopPropagation()
                onDeleteStage()
              }}
              size="sm"
              type="button"
              variant="ghost"
            >
              <Trash2 className="h-3.5 w-3.5" />
              删除
            </Button>
          )}
          </div>
          {isThreeLevel && (
            <button
              className="inline-flex items-center gap-1 rounded-full bg-white/85 px-2 py-1 text-xs text-muted-foreground transition hover:text-primary"
              onClick={(event) => event.stopPropagation()}
              type="button"
              {...dragHandleProps}
            >
              <GripVertical className="h-3.5 w-3.5" />
              拖拽排序
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

function SortableStageCard(props: Parameters<typeof StageCard>[0]) {
  const { stage } = props
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: stage.id,
  })

  return (
    <div
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
      }}
      className={cn(isDragging && 'opacity-75')}
    >
      <StageCard
        {...props}
        dragHandleProps={{
          ...attributes,
          ...listeners,
        }}
      />
    </div>
  )
}

interface ExecutionItemCardProps {
  item: ExecutionItem
  positionLabel: string
  tone: 'current' | 'followUp'
  onUpdateItem: (
    itemId: string,
    patch: Partial<Pick<ExecutionItem, 'title' | 'remark'>>,
  ) => void
  onDeleteItem: (itemId: string) => void
}

function ExecutionItemCard({
  item,
  positionLabel,
  tone,
  onUpdateItem,
  onDeleteItem,
}: ExecutionItemCardProps) {
  return (
    <div
      className={cn(
        'rounded-[24px] border p-4',
        tone === 'current'
          ? 'border-emerald-200 bg-emerald-50/70'
          : 'border-border/70 bg-[#fcfaf5]',
      )}
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span
            className={cn(
              'text-xs uppercase tracking-[0.18em]',
              tone === 'current' ? 'text-emerald-700/80' : 'text-primary/56',
            )}
          >
            {positionLabel}
          </span>
          {item.isNow && <Badge variant="success">当前事项</Badge>}
        </div>
        <Button
          className="rounded-full"
          onClick={() => onDeleteItem(item.id)}
          size="sm"
          type="button"
          variant="ghost"
        >
          <Trash2 className="h-3.5 w-3.5" />
          删除
        </Button>
      </div>
      <div className="grid gap-3">
        <Input
          className={cn(inputClassName, 'bg-white')}
          onChange={(event) => onUpdateItem(item.id, { title: event.target.value })}
          onKeyDown={handleEditInputKeyDown}
          value={item.title}
        />
        <div className="grid gap-3 sm:grid-cols-[140px_minmax(0,1fr)]">
          <Input
            className={cn(inputClassName, 'bg-white')}
            onChange={(event) => onUpdateItem(item.id, { remark: event.target.value })}
            onKeyDown={handleEditInputKeyDown}
            placeholder="填写备注"
            value={item.remark ?? ''}
          />
          <p className="text-sm leading-7 text-muted-foreground">
            这里用来补充动作标准、注意点或这条事项的简短说明。
          </p>
        </div>
      </div>
    </div>
  )
}

function SortableExecutionItemCard({
  item,
  positionLabel,
  onUpdateItem,
  onDeleteItem,
  onSetNowItem,
}: Omit<ExecutionItemCardProps, 'tone'> & {
  onSetNowItem: (itemId: string) => void
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: item.id,
  })

  return (
    <div
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
      }}
      className={cn(isDragging && 'opacity-70')}
    >
      <div className="rounded-[24px] border border-border/70 bg-[#fcfaf5] p-4 shadow-[0_10px_24px_rgba(74,64,52,0.04)]">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="text-xs uppercase tracking-[0.18em] text-primary/56">
              {positionLabel}
            </span>
            <button
              className="inline-flex items-center gap-1 rounded-full bg-white/80 px-2 py-1 text-xs text-muted-foreground transition hover:text-primary"
              type="button"
              {...attributes}
              {...listeners}
            >
              <GripVertical className="h-3.5 w-3.5" />
              拖拽排序
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              className="rounded-full"
              onClick={() => onSetNowItem(item.id)}
              size="sm"
              type="button"
              variant="outline"
            >
              设为当前
            </Button>
            <Button
              className="rounded-full"
              onClick={() => onDeleteItem(item.id)}
              size="sm"
              type="button"
              variant="ghost"
            >
              <Trash2 className="h-3.5 w-3.5" />
              删除
            </Button>
          </div>
        </div>
        <div className="grid gap-3">
          <Input
            className={cn(inputClassName, 'bg-white')}
            onChange={(event) => onUpdateItem(item.id, { title: event.target.value })}
            onKeyDown={handleEditInputKeyDown}
            value={item.title}
          />
          <Input
            className={cn(inputClassName, 'bg-white')}
            onChange={(event) => onUpdateItem(item.id, { remark: event.target.value })}
            onKeyDown={handleEditInputKeyDown}
            placeholder="填写备注"
            value={item.remark ?? ''}
          />
        </div>
      </div>
    </div>
  )
}
