import { type FormEvent, useId } from 'react'
import { CalendarIcon, X } from 'lucide-react'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Calendar } from '@/components/ui/calendar'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import type { ProgressDraft } from '@/features/executor/progressDraft'
import { inferContextType } from '@/features/executor/store'
import type { ExecutionItem, Stage, Task, WorkspaceSettings } from '@/features/executor/types'
import { cn } from '@/lib/utils'

function parseDateValue(value: string) {
  if (!value) {
    return undefined
  }

  const [year, month, day] = value.split('-').map((part) => Number(part))
  if (!year || !month || !day) {
    return undefined
  }

  return new Date(year, month - 1, day, 12)
}

function formatDateValue(date: Date) {
  const year = date.getFullYear()
  const month = `${date.getMonth() + 1}`.padStart(2, '0')
  const day = `${date.getDate()}`.padStart(2, '0')
  return `${year}-${month}-${day}`
}

function formatDateButtonLabel(value: string) {
  const parsed = parseDateValue(value)
  if (!parsed) {
    return '选择日期'
  }

  return new Intl.DateTimeFormat('zh-CN', {
    month: 'numeric',
    day: 'numeric',
    weekday: 'short',
  }).format(parsed)
}

interface ProgressEntryDialogProps {
  open: boolean
  settings: WorkspaceSettings
  currentTask?: Task
  currentStage?: Stage
  nowItem?: ExecutionItem
  draft: ProgressDraft
  isEditing: boolean
  onChange: (patch: Partial<ProgressDraft>) => void
  onSubmit: (event: FormEvent<HTMLFormElement>) => void
  onClose: () => void
  onNavigateSettings: () => void
}

export function ProgressEntryDialog({
  open,
  settings,
  currentTask,
  currentStage,
  nowItem,
  draft,
  isEditing,
  onChange,
  onSubmit,
  onClose,
  onNavigateSettings,
}: ProgressEntryDialogProps) {
  const noteId = useId()
  const completeNowItemId = useId()
  const dateId = useId()
  const contextTypeId = useId()
  const remarkId = useId()
  const hasCurrentChain = Boolean(currentTask)
  const shouldShowStage = settings.hierarchyMode === 'three_level'

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) {
          onClose()
        }
      }}
    >
      <DialogContent showCloseButton={false}>
        <DialogHeader className="space-y-4 px-6 pb-4 pt-6">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-2">
              <p className="text-xs uppercase tracking-[0.22em] text-primary/50">进展记录</p>
              <DialogTitle className="font-display text-3xl leading-tight">
                {isEditing ? '编辑进展记录' : '记录本次进展'}
              </DialogTitle>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2">
              {currentTask && (
                <Badge className="border-primary/15 bg-[#f8f5ee] text-primary/70" variant="outline">
                  {`${settings.taskLabel}：${currentTask.name}`}
                </Badge>
              )}
              {shouldShowStage && currentStage && (
                <Badge className="border-primary/15 bg-[#f8f5ee] text-primary/70" variant="outline">
                  {`${settings.stageLabel}：${currentStage.title}`}
                </Badge>
              )}
              <DialogClose asChild>
                <Button aria-label="关闭" className="rounded-full" size="icon" type="button" variant="ghost">
                  <X className="h-4 w-4" />
                </Button>
              </DialogClose>
            </div>
          </div>
          <DialogDescription className="text-sm leading-7 text-muted-foreground">
            这里不记录你花了多久，只记录你究竟把哪件事往前推了一步。
          </DialogDescription>
        </DialogHeader>

        <div className="px-6 pb-6">
          {hasCurrentChain ? (
            <form className="space-y-5" onSubmit={onSubmit}>
              <div className="space-y-2">
                <Label
                  className="block text-xs font-semibold uppercase tracking-[0.18em] text-primary/52"
                  htmlFor={noteId}
                >
                  进展内容
                </Label>
                <Textarea
                  className="min-h-[124px] rounded-[20px] border-border/80 bg-white/80 px-4 py-3 text-sm text-foreground outline-none transition focus-visible:border-primary/50 focus-visible:bg-white focus-visible:ring-4 focus-visible:ring-primary/10"
                  id={noteId}
                  onChange={(event) => onChange({ note: event.target.value })}
                  placeholder={
                    nowItem?.title
                      ? `默认会从“现在就做这件事情”开始：${nowItem.title}`
                      : `例如：把当前${settings.taskLabel}${shouldShowStage ? `里的当前${settings.stageLabel}` : ''}真正往前推进了一步`
                  }
                  required
                  value={draft.note}
                />
              </div>

              {!isEditing && (
                <div className="space-y-3 rounded-[22px] border border-border/70 bg-[#f9f5ed] p-4">
                  {nowItem ? (
                    <>
                      <div className="space-y-1">
                        <p className="text-sm font-medium text-primary">当前执行入口</p>
                        <p className="text-sm leading-7 text-primary/78">{nowItem.title}</p>
                      </div>
                      <div className="flex items-start gap-3">
                        <Checkbox
                          checked={draft.completeImmediateAction}
                          className="mt-1"
                          id={completeNowItemId}
                          onCheckedChange={(checked) =>
                            onChange({ completeImmediateAction: checked === true })
                          }
                        />
                        <Label
                          className="text-sm leading-7 text-primary"
                          htmlFor={completeNowItemId}
                        >
                          这条“现在就做这件事情”已经完成
                        </Label>
                      </div>
                    </>
                  ) : (
                    <p className="text-sm leading-7 text-primary/78">
                      当前还没有选中的“现在就做这件事情”。这次记录会挂到当前
                      {settings.taskLabel}
                      {shouldShowStage && ` / ${settings.stageLabel}`}
                      上，但不会关联到某条具体{settings.itemLabel}。
                    </p>
                  )}
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label
                    className="block text-xs font-semibold uppercase tracking-[0.18em] text-primary/52"
                    htmlFor={dateId}
                  >
                    日期
                  </Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        className={cn(
                          'h-auto w-full justify-between rounded-[20px] border border-border/80 bg-white/80 px-4 py-3 text-sm font-normal text-foreground outline-none transition hover:bg-white focus-visible:border-primary/50 focus-visible:bg-white focus-visible:ring-4 focus-visible:ring-primary/10',
                          !draft.date && 'text-muted-foreground',
                        )}
                        id={dateId}
                        type="button"
                        variant="outline"
                      >
                        {formatDateButtonLabel(draft.date)}
                        <CalendarIcon className="h-4 w-4 text-muted-foreground" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent align="start" className="w-auto rounded-[24px] p-0">
                      <Calendar
                        autoFocus
                        mode="single"
                        onSelect={(selectedDate) => {
                          if (!selectedDate) {
                            return
                          }

                          const nextDate = formatDateValue(selectedDate)
                          onChange({
                            date: nextDate,
                            contextType: inferContextType(nextDate),
                          })
                        }}
                        selected={parseDateValue(draft.date)}
                      />
                    </PopoverContent>
                  </Popover>
                </div>

                <div className="space-y-2">
                  <Label
                    className="block text-xs font-semibold uppercase tracking-[0.18em] text-primary/52"
                    htmlFor={contextTypeId}
                  >
                    场景类型
                  </Label>
                  <Select
                    onValueChange={(value) =>
                      onChange({
                        contextType: value as ProgressDraft['contextType'],
                      })
                    }
                    value={draft.contextType}
                  >
                    <SelectTrigger
                      className="h-auto rounded-[20px] border-border/80 bg-white/80 px-4 py-3 text-sm text-foreground outline-none transition focus-visible:border-primary/50 focus-visible:bg-white focus-visible:ring-4 focus-visible:ring-primary/10"
                      id={contextTypeId}
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="weekday">工作日</SelectItem>
                      <SelectItem value="weekend">周末</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label
                  className="block text-xs font-semibold uppercase tracking-[0.18em] text-primary/52"
                  htmlFor={remarkId}
                >
                  备注
                </Label>
                <Textarea
                  className="min-h-[96px] rounded-[20px] border-border/80 bg-white/80 px-4 py-3 text-sm text-foreground outline-none transition focus-visible:border-primary/50 focus-visible:bg-white focus-visible:ring-4 focus-visible:ring-primary/10"
                  id={remarkId}
                  onChange={(event) => onChange({ remark: event.target.value })}
                  placeholder="可选。只在需要补充背景、卡点或上下文时再写。"
                  value={draft.remark}
                />
              </div>

              <DialogFooter className="flex-wrap justify-start gap-3 sm:justify-start">
                <Button className="rounded-full px-5" type="submit">
                  {isEditing ? '保存修改' : '保存这次进展'}
                </Button>
                <Button
                  className="rounded-full"
                  onClick={onClose}
                  type="button"
                  variant="outline"
                >
                  取消
                </Button>
              </DialogFooter>
            </form>
          ) : (
            <Alert className="space-y-4 rounded-[22px] border-border/70 bg-[#fcfaf5] p-5">
              <AlertTitle className="font-medium text-primary">还不能直接记录本次进展</AlertTitle>
              <AlertDescription className="leading-7 text-muted-foreground">
                还没有可绑定的当前链条，先去设置页补齐当前{settings.taskLabel}
                {shouldShowStage && `、${settings.stageLabel}`}
                和 {settings.itemLabel}，再回来记录本次进展。
              </AlertDescription>
              <div className="col-start-1 flex flex-wrap gap-3">
                <Button
                  className="rounded-full px-5"
                  onClick={() => {
                    onClose()
                    onNavigateSettings()
                  }}
                  type="button"
                >
                  去设置页
                </Button>
                <Button className="rounded-full" onClick={onClose} type="button" variant="outline">
                  先关闭
                </Button>
              </div>
            </Alert>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
