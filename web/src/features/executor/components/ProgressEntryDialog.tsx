import { type FormEvent, useId } from 'react'
import { X } from 'lucide-react'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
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
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { inferContextType } from '@/features/executor/store'
import type { ProgressDraft } from '@/features/executor/progressDraft'
import type { Goal, NextAction } from '@/features/executor/types'

interface ProgressEntryDialogProps {
  open: boolean
  mainGoal?: Goal
  immediateAction?: NextAction
  draft: ProgressDraft
  isEditing: boolean
  onChange: (patch: Partial<ProgressDraft>) => void
  onSubmit: (event: FormEvent<HTMLFormElement>) => void
  onClose: () => void
  onNavigateSettings: () => void
}

export function ProgressEntryDialog({
  open,
  mainGoal,
  immediateAction,
  draft,
  isEditing,
  onChange,
  onSubmit,
  onClose,
  onNavigateSettings,
}: ProgressEntryDialogProps) {
  const noteId = useId()
  const completeImmediateActionId = useId()
  const dateId = useId()
  const contextTypeId = useId()
  const remarkId = useId()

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
              <p className="text-xs uppercase tracking-[0.22em] text-primary/50">
                Progress Entry
              </p>
              <DialogTitle className="font-display text-3xl leading-tight">
                {isEditing ? '编辑推进记录' : '记录本次推进'}
              </DialogTitle>
            </div>

            <div className="flex items-center gap-2">
              {mainGoal && (
                <Badge
                  className="border-primary/15 bg-[#f8f5ee] text-primary/70"
                  variant="outline"
                >
                  {mainGoal.name}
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
          {mainGoal ? (
            <form className="space-y-5" onSubmit={onSubmit}>
              <div className="space-y-2">
                <Label
                  className="block text-xs font-semibold uppercase tracking-[0.18em] text-primary/52"
                  htmlFor={noteId}
                >
                  推进内容
                </Label>
                <Textarea
                  className="min-h-[124px] rounded-[20px] border-border/80 bg-white/80 px-4 py-3 text-sm text-foreground outline-none transition focus-visible:border-primary/50 focus-visible:bg-white focus-visible:ring-4 focus-visible:ring-primary/10"
                  id={noteId}
                  onChange={(event) => onChange({ note: event.target.value })}
                  placeholder={
                    immediateAction?.title
                      ? `默认会从立即行动开始：${immediateAction.title}`
                      : '例如：把首页的下一步动作高亮逻辑接好了'
                  }
                  required
                  value={draft.note}
                />
              </div>

              {!isEditing && (
                <div className="flex items-start gap-3 rounded-[22px] border border-border/70 bg-[#f9f5ed] p-4">
                  <Checkbox
                    checked={draft.completeImmediateAction}
                    className="mt-1"
                    id={completeImmediateActionId}
                    onCheckedChange={(checked) =>
                      onChange({ completeImmediateAction: checked === true })
                    }
                  />
                  <Label
                    className="text-sm leading-7 text-primary"
                    htmlFor={completeImmediateActionId}
                  >
                    完成并进入下一步
                  </Label>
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
                  <Input
                    className="h-auto rounded-[20px] border-border/80 bg-white/80 px-4 py-3 text-sm text-foreground outline-none transition focus-visible:border-primary/50 focus-visible:bg-white focus-visible:ring-4 focus-visible:ring-primary/10"
                    id={dateId}
                    onChange={(event) => {
                      const nextDate = event.target.value
                      onChange({
                        date: nextDate,
                        contextType: inferContextType(nextDate),
                      })
                    }}
                    required
                    type="date"
                    value={draft.date}
                  />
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
                  {isEditing ? '保存修改' : '保存这次推进'}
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
              <AlertTitle className="font-medium text-primary">还不能直接记录推进</AlertTitle>
              <AlertDescription className="leading-7 text-muted-foreground">
                还没有可绑定的主线，先去设置页补齐主线、阶段目标和下一步动作，再回来记录推进。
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
