import { type ReactNode, useRef } from 'react'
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
  Flag,
  GripVertical,
  Layers3,
  Plus,
  RotateCcw,
  Target,
  Trash2,
  Upload,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { LABEL_PRESETS } from '@/features/executor/store'
import type {
  ExecutionItem,
  HierarchyMode,
  LabelPresetId,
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
  maintainTasks: Task[]
  currentTaskStages: Stage[]
  currentStage?: Stage
  currentStageItems: ExecutionItem[]
  nowItem?: ExecutionItem
  newFocusTaskName: string
  newMaintainTaskName: string
  newStageTitle: string
  newExecutionItemTitle: string
  onUpdateCurrentTask: (patch: Partial<Task>) => void
  onActivateTask: (taskId: string) => void
  onCreateFocusTask: () => void
  onSetNewFocusTaskName: (name: string) => void
  onCreateMaintainTask: () => void
  onSetNewMaintainTaskName: (name: string) => void
  onUpdateMaintainTask: (taskId: string, name: string) => void
  onDeleteMaintainTask: (taskId: string) => void
  onCreateStage: () => void
  onSetNewStageTitle: (title: string) => void
  onUpdateStage: (stageId: string, title: string) => void
  onActivateStage: (stageId: string) => void
  onDeleteStage: (stageId: string) => void
  onAddExecutionItem: () => void
  onSetNewExecutionItemTitle: (title: string) => void
  onUpdateExecutionItem: (
    itemId: string,
    patch: Partial<Pick<ExecutionItem, 'title' | 'plannedAt'>>,
  ) => void
  onDeleteExecutionItem: (itemId: string) => void
  onSetNowExecutionItem: (itemId: string) => void
  onReorderExecutionItem: (itemId: string, targetItemId: string) => void
  onSetHierarchyMode: (mode: HierarchyMode) => void
  onApplyLabelPreset: (labelPresetId: Exclude<LabelPresetId, 'custom'>) => void
  onUpdateLabel: (field: 'taskLabel' | 'stageLabel' | 'itemLabel', value: string) => void
  onExportBackup: () => void
  onImportBackup: (file: File | null) => Promise<void>
  onClearData: () => void
  onResetSeedData: () => void
}

export function SettingsPage({
  settings,
  isThreeLevel,
  currentTask,
  tasks,
  maintainTasks,
  currentTaskStages,
  currentStage,
  currentStageItems,
  nowItem,
  newFocusTaskName,
  newMaintainTaskName,
  newStageTitle,
  newExecutionItemTitle,
  onUpdateCurrentTask,
  onActivateTask,
  onCreateFocusTask,
  onSetNewFocusTaskName,
  onCreateMaintainTask,
  onSetNewMaintainTaskName,
  onUpdateMaintainTask,
  onDeleteMaintainTask,
  onCreateStage,
  onSetNewStageTitle,
  onUpdateStage,
  onActivateStage,
  onDeleteStage,
  onAddExecutionItem,
  onSetNewExecutionItemTitle,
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
  const followUpItems = currentStageItems.filter((item) => item.id !== nowItem?.id)
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  )

  function handleExecutionItemDragEnd(event: DragEndEvent) {
    const { active, over } = event
    if (!over || active.id === over.id) {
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

    onReorderExecutionItem(movingItemId, anchorItemId)
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1.36fr)_minmax(320px,0.94fr)]">
        <div className="space-y-6">
          <Card className="rounded-[30px] border-white/70 bg-white/84 shadow-[0_18px_60px_rgba(74,64,52,0.08)]">
            <CardHeader className="space-y-2 pb-5">
              <div className="inline-flex w-fit items-center gap-2 rounded-full border border-primary/10 bg-[#f6f1e8] px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-primary/72">
                <Target className="h-4 w-4" />
                主线链条
              </div>
              <CardTitle className="font-display text-3xl text-primary">
                只围绕当前主线补设置
              </CardTitle>
              <p className="max-w-3xl text-sm leading-7 text-muted-foreground">
                左侧这块只处理真正影响首页执行入口的内容。顺着 01、02、03 往下补，页面会始终围绕唯一当前链条工作。
              </p>
            </CardHeader>

            <CardContent className="space-y-5">
              <SectionBlock
                description={`先确认唯一的当前${settings.taskLabel}。其他备选仍然保留，但不占首页的执行中心。`}
                index="01"
                title={`当前${settings.taskLabel}`}
              >
                <Field>
                  <FieldLabel>{`当前${settings.taskLabel}名称`}</FieldLabel>
                  <input
                    className={inputClassName}
                    disabled={!currentTask}
                    onChange={(event) => onUpdateCurrentTask({ name: event.target.value })}
                    placeholder={
                      currentTask
                        ? `例如：Vibe Coding`
                        : `请先在下方新建一个${settings.taskLabel}`
                    }
                    value={currentTask?.name ?? ''}
                  />
                </Field>

                <div className="space-y-3">
                  <FieldLabel>{`已有${settings.taskLabel}`}</FieldLabel>
                  {tasks.length > 0 ? (
                    <div className="space-y-3">
                      {tasks.map((task) => (
                        <div
                          className="flex flex-col gap-3 rounded-[22px] border border-border/70 bg-[#fdfcf8] px-4 py-4 sm:flex-row sm:items-center sm:justify-between"
                          key={task.id}
                        >
                          <div className="space-y-1">
                            <p className="text-sm font-medium text-primary">{task.name}</p>
                            <p className="text-xs leading-6 text-muted-foreground">
                              {task.id === currentTask?.id
                                ? `它当前承担唯一的增长责任。`
                                : `保留为备选主线，需要时再切回来。`}
                            </p>
                          </div>
                          {task.id === currentTask?.id ? (
                            <Badge variant="success">{`当前${settings.taskLabel}`}</Badge>
                          ) : (
                            <Button
                              className="rounded-full"
                              onClick={() => onActivateTask(task.id)}
                              size="sm"
                              type="button"
                              variant="outline"
                            >
                              切换到这里
                            </Button>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <EmptyHint description={`还没有任何${settings.taskLabel}。先建一个当前主线，其他配置才有落点。`} />
                  )}
                </div>

                <InlineCreateRow
                  actionLabel="新建"
                  onAction={onCreateFocusTask}
                  onChange={onSetNewFocusTaskName}
                  placeholder={`新增一个新的${settings.taskLabel}`}
                  value={newFocusTaskName}
                />
              </SectionBlock>

              {isThreeLevel && (
                <SectionBlock
                  description={`同一时间只保留一个当前${settings.stageLabel}。这一步把当前主线再往下收窄成一个明确阶段。`}
                  index="02"
                  title={`${settings.stageLabel}管理`}
                >
                  {currentTask ? (
                    <div className="space-y-3">
                      {currentTaskStages.map((stage) => (
                        <div
                          className="rounded-[22px] border border-border/70 bg-[#fdfcf8] p-4"
                          key={stage.id}
                        >
                          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                            <input
                              className={inputClassName}
                              onChange={(event) => onUpdateStage(stage.id, event.target.value)}
                              value={stage.title}
                            />
                            <div className="flex flex-wrap gap-2 sm:justify-end">
                              {stage.active ? (
                                <Badge variant="success">{`当前${settings.stageLabel}`}</Badge>
                              ) : (
                                <Button
                                  className="rounded-full"
                                  onClick={() => onActivateStage(stage.id)}
                                  size="sm"
                                  type="button"
                                  variant="outline"
                                >
                                  设为当前
                                </Button>
                              )}
                              <Button
                                className="rounded-full"
                                disabled={currentTaskStages.length <= 1}
                                onClick={() => onDeleteStage(stage.id)}
                                size="sm"
                                type="button"
                                variant="ghost"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                删除
                              </Button>
                            </div>
                          </div>
                        </div>
                      ))}

                      <InlineCreateRow
                        actionLabel="添加"
                        onAction={onCreateStage}
                        onChange={onSetNewStageTitle}
                        placeholder={`新增一个${settings.stageLabel}`}
                        value={newStageTitle}
                      />
                    </div>
                  ) : (
                    <EmptyHint description={`先创建当前${settings.taskLabel}，这里才能继续管理${settings.stageLabel}。`} />
                  )}
                </SectionBlock>
              )}

              <SectionBlock
                description={`保持在 3-5 条最稳。第一条是“现在就做这件事情”，其余项只保留顺序，不让列表变成堆积区。`}
                index={isThreeLevel ? '03' : '02'}
                title={`${settings.itemLabel}管理`}
              >
                {currentTask && currentStage ? (
                  <>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <ContextBadge
                        label={isThreeLevel ? `当前${settings.stageLabel}` : '当前链条'}
                        value={currentStage.title}
                      />
                      <ContextBadge
                        label="当前“现在就做”"
                        value={nowItem?.title || '还没指定'}
                      />
                    </div>

                    {currentStageItems.length > 0 ? (
                      <div className="space-y-3">
                        {nowItem && (
                          <ExecutionItemCard
                            item={nowItem}
                            onDeleteItem={onDeleteExecutionItem}
                            onUpdateItem={onUpdateExecutionItem}
                            positionLabel="01"
                          />
                        )}

                        {followUpItems.length > 0 && (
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
                                    onDeleteItem={onDeleteExecutionItem}
                                    onSetNowItem={onSetNowExecutionItem}
                                    onUpdateItem={onUpdateExecutionItem}
                                    positionLabel={`${index + 2}`.padStart(2, '0')}
                                  />
                                ))}
                              </div>
                            </SortableContext>
                          </DndContext>
                        )}
                      </div>
                    ) : (
                      <EmptyHint description={`还没有${settings.itemLabel}。建议先写 3 条今晚就能直接开始的具体动作。`} />
                    )}
                  </>
                ) : (
                  <EmptyHint
                    description={`先准备好当前${settings.taskLabel}${isThreeLevel ? `和当前${settings.stageLabel}` : ''}，这里才能继续管理${settings.itemLabel}。`}
                  />
                )}

                <InlineCreateRow
                  actionLabel="添加"
                  onAction={onAddExecutionItem}
                  onChange={onSetNewExecutionItemTitle}
                  placeholder={`新增一个${settings.itemLabel}`}
                  value={newExecutionItemTitle}
                />
              </SectionBlock>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6 xl:sticky xl:top-6 xl:self-start">
          <Card className="rounded-[28px] border-white/70 bg-white/84 shadow-[0_18px_60px_rgba(74,64,52,0.08)]">
            <CardHeader className="space-y-2 pb-4">
              <div className="flex items-center gap-2 text-primary/75">
                <Layers3 className="h-4 w-4" />
                <CardTitle className="text-[22px] text-primary">结构模式与术语</CardTitle>
              </div>
              <p className="text-sm leading-7 text-muted-foreground">
                这部分只影响全局结构和文案，不应该打断你补当前主线的节奏，所以集中放在侧栏。
              </p>
            </CardHeader>
            <CardContent className="space-y-6">
              <Field>
                <FieldLabel>结构模式</FieldLabel>
                <div className="grid gap-3 sm:grid-cols-2">
                  <ModeCard
                    active={settings.hierarchyMode === 'two_level'}
                    description="任务直接承接执行事项，信息更短。"
                    onClick={() => onSetHierarchyMode('two_level')}
                    title="简洁模式"
                  />
                  <ModeCard
                    active={settings.hierarchyMode === 'three_level'}
                    description="任务下再拆阶段，适合主线更长时。"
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
                  <input
                    className={inputClassName}
                    onChange={(event) => onUpdateLabel('taskLabel', event.target.value)}
                    value={settings.taskLabel}
                  />
                </Field>
                {isThreeLevel && (
                  <Field>
                    <FieldLabel>中层名称</FieldLabel>
                    <input
                      className={inputClassName}
                      onChange={(event) => onUpdateLabel('stageLabel', event.target.value)}
                      value={settings.stageLabel}
                    />
                  </Field>
                )}
                <div className={cn(isThreeLevel && 'sm:col-span-2')}>
                  <Field>
                    <FieldLabel>底层名称</FieldLabel>
                    <input
                      className={inputClassName}
                      onChange={(event) => onUpdateLabel('itemLabel', event.target.value)}
                      value={settings.itemLabel}
                    />
                  </Field>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="rounded-[28px] border-white/70 bg-white/84 shadow-[0_18px_60px_rgba(74,64,52,0.08)]">
            <CardHeader className="space-y-2 pb-4">
              <div className="flex items-center gap-2 text-primary/75">
                <Flag className="h-4 w-4" />
                <CardTitle className="text-[22px] text-primary">继续维持任务</CardTitle>
              </div>
              <p className="text-sm leading-7 text-muted-foreground">
                这些任务可以继续存在，但不和当前主线抢视觉中心，所以只保留轻量列表。
              </p>
            </CardHeader>
            <CardContent className="space-y-3">
              {maintainTasks.length > 0 ? (
                maintainTasks.map((task) => (
                  <div
                    className="flex flex-col gap-3 rounded-[20px] border border-border/70 bg-[#fdfcf8] p-3"
                    key={task.id}
                  >
                    <input
                      className={cn(inputClassName, 'bg-transparent')}
                      onChange={(event) => onUpdateMaintainTask(task.id, event.target.value)}
                      value={task.name}
                    />
                    <div className="flex flex-wrap justify-end gap-2">
                      <Button
                        className="rounded-full"
                        onClick={() => onActivateTask(task.id)}
                        size="sm"
                        type="button"
                        variant="outline"
                      >
                        设为当前主线
                      </Button>
                      <Button
                        className="rounded-full"
                        onClick={() => onDeleteMaintainTask(task.id)}
                        size="sm"
                        type="button"
                        variant="ghost"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        删除
                      </Button>
                    </div>
                  </div>
                ))
              ) : (
                <EmptyHint description="还没有继续维持任务。只有你明确需要继续保温的方向，才建议放进这里。" />
              )}

              <InlineCreateRow
                actionLabel="添加"
                onAction={onCreateMaintainTask}
                onChange={onSetNewMaintainTaskName}
                placeholder="新增一个需要继续维持的任务"
                value={newMaintainTaskName}
              />
            </CardContent>
          </Card>

          <Card className="rounded-[28px] border-[#d8b8a8] bg-[linear-gradient(180deg,rgba(255,248,244,0.96),rgba(252,244,239,0.9))] shadow-[0_18px_60px_rgba(122,78,57,0.08)]">
            <CardHeader className="space-y-2 pb-4">
              <div className="flex items-center gap-2 text-[#8c5a46]">
                <AlertTriangle className="h-4 w-4" />
                <CardTitle className="text-[22px] text-[#8c5a46]">数据与恢复</CardTitle>
              </div>
              <p className="text-sm leading-7 text-[#8f6f62]">
                把备份、导入和清空集中到一起，避免它们混进主线设置区造成误触。
              </p>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="rounded-[22px] border border-[#e3c8bb] bg-white/70 p-4">
                <p className="text-sm font-medium text-[#8c5a46]">推荐动作</p>
                <p className="mt-2 text-sm leading-7 text-[#7e6155]">
                  改较大结构前先导出一份备份。导入用于恢复状态，重置 seed data 仅用于回到演示版本。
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
  )
}

function ContextBadge({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[20px] border border-border/70 bg-[#f8f4eb] px-4 py-3">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary/56">{label}</p>
      <p className="mt-2 text-sm leading-7 text-primary">{value}</p>
    </div>
  )
}

function InlineCreateRow({
  value,
  placeholder,
  onChange,
  onAction,
  actionLabel,
}: {
  value: string
  placeholder: string
  onChange: (value: string) => void
  onAction: () => void
  actionLabel: string
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row">
      <input
        className={inputClassName}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        value={value}
      />
      <Button className="rounded-full px-5 sm:self-start" onClick={onAction} type="button">
        <Plus className="h-4 w-4" />
        {actionLabel}
      </Button>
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

function SectionBlock({
  index,
  title,
  description,
  children,
}: {
  index: string
  title: string
  description: string
  children: ReactNode
}) {
  return (
    <section className="rounded-[26px] border border-border/70 bg-[#fcfaf5] p-5 sm:p-6">
      <div className="flex flex-col gap-3 border-b border-border/60 pb-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 text-primary">
            <span className="rounded-full bg-primary px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-primary-foreground">
              {index}
            </span>
            <h3 className="text-lg font-semibold text-primary">{title}</h3>
          </div>
          <p className="max-w-3xl text-sm leading-7 text-muted-foreground">{description}</p>
        </div>
      </div>
      <div className="mt-5 space-y-4">{children}</div>
    </section>
  )
}

interface ExecutionItemCardProps {
  item: ExecutionItem
  positionLabel: string
  onUpdateItem: (
    itemId: string,
    patch: Partial<Pick<ExecutionItem, 'title' | 'plannedAt'>>,
  ) => void
  onDeleteItem: (itemId: string) => void
}

function ExecutionItemCard({
  item,
  positionLabel,
  onUpdateItem,
  onDeleteItem,
}: ExecutionItemCardProps) {
  return (
    <div className="rounded-[24px] border border-emerald-200 bg-emerald-50/70 p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="text-xs uppercase tracking-[0.18em] text-emerald-700/80">
            {positionLabel}
          </span>
          {item.isNow && <Badge variant="success">现在就做这件事情</Badge>}
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-white/80 px-2 py-1 text-xs text-emerald-700">
          <GripVertical className="h-3.5 w-3.5" />
          固定首位
        </span>
      </div>
      <div className="grid gap-3">
        <input
          className={cn(inputClassName, 'bg-white')}
          onChange={(event) => onUpdateItem(item.id, { title: event.target.value })}
          value={item.title}
        />
        <Field>
          <FieldLabel>计划时间</FieldLabel>
          <input
            className={cn(inputClassName, 'bg-white')}
            onChange={(event) => onUpdateItem(item.id, { plannedAt: event.target.value })}
            type="datetime-local"
            value={item.plannedAt ?? ''}
          />
        </Field>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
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
  )
}

interface SortableExecutionItemCardProps extends ExecutionItemCardProps {
  onSetNowItem: (itemId: string) => void
}

function SortableExecutionItemCard({
  item,
  positionLabel,
  onUpdateItem,
  onDeleteItem,
  onSetNowItem,
}: SortableExecutionItemCardProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: item.id,
  })

  return (
    <div
      className={cn(
        'rounded-[22px] border border-border/70 bg-white/86 p-4 transition',
        isDragging && 'opacity-60',
      )}
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
      }}
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <span className="text-xs uppercase tracking-[0.18em] text-muted-foreground">
          {positionLabel}
        </span>
        <Button
          className="rounded-full text-muted-foreground"
          size="sm"
          type="button"
          variant="ghost"
          {...attributes}
          {...listeners}
        >
          <GripVertical className="h-3.5 w-3.5" />
          拖动排序
        </Button>
      </div>

      <div className="grid gap-3">
        <input
          className={inputClassName}
          onChange={(event) => onUpdateItem(item.id, { title: event.target.value })}
          value={item.title}
        />
        <Field>
          <FieldLabel>计划时间</FieldLabel>
          <input
            className={inputClassName}
            onChange={(event) => onUpdateItem(item.id, { plannedAt: event.target.value })}
            type="datetime-local"
            value={item.plannedAt ?? ''}
          />
        </Field>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        <Button
          className="rounded-full"
          onClick={() => onSetNowItem(item.id)}
          size="sm"
          type="button"
          variant="outline"
        >
          设为现在就做这件事情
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
  )
}
