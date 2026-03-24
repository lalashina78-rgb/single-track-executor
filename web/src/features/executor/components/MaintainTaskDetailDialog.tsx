import { CheckCircle2, Leaf, ListChecks, X } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import type { ExecutionItem, Stage, Task, WorkspaceSettings } from '@/features/executor/types'
import { EmptyHint } from './EmptyHint'

interface MaintainTaskDetailDialogProps {
  open: boolean
  settings: WorkspaceSettings
  task?: Task
  stage?: Stage
  items: ExecutionItem[]
  nowItem?: ExecutionItem
  onClose: () => void
  onRecordItemProgress: (itemId: string) => void
}

export function MaintainTaskDetailDialog({
  open,
  settings,
  task,
  stage,
  items,
  nowItem,
  onClose,
  onRecordItemProgress,
}: MaintainTaskDetailDialogProps) {
  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) {
          onClose()
        }
      }}
    >
      <DialogContent className="max-w-3xl" showCloseButton={false}>
        <DialogHeader className="space-y-4 px-6 pb-4 pt-6">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-3">
              <div className="inline-flex items-center gap-2 rounded-full border border-primary/10 bg-[#f6f1e8] px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-primary/72">
                <Leaf className="h-3.5 w-3.5" />
                继续维持任务
              </div>
              <div className="space-y-2">
                <DialogTitle className="font-display text-3xl leading-tight">
                  {task?.name ?? '事项列表'}
                </DialogTitle>
                {stage && settings.hierarchyMode === 'three_level' && (
                  <p className="text-sm leading-7 text-muted-foreground">
                    当前{settings.stageLabel}：{stage.title}
                  </p>
                )}
              </div>
            </div>

            <DialogClose asChild>
              <Button aria-label="关闭" className="rounded-full" size="icon" type="button" variant="ghost">
                <X className="h-4 w-4" />
              </Button>
            </DialogClose>
          </div>
        </DialogHeader>

        <div className="space-y-4 px-6 pb-6">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-primary/56">
            <ListChecks className="h-4 w-4" />
            只读事项列表
          </div>

          {items.length > 0 ? (
            <div className="space-y-3">
              {items.map((item, index) => (
                <div
                  key={item.id}
                  className="rounded-[24px] border border-border/70 bg-[#fcfaf5] p-4 shadow-[0_10px_24px_rgba(74,64,52,0.04)]"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs uppercase tracking-[0.18em] text-primary/56">
                          {`${index + 1}`.padStart(2, '0')}
                        </span>
                        {item.id === nowItem?.id && <Badge variant="success">当前事项</Badge>}
                      </div>
                      <p className="text-sm leading-7 text-primary">{item.title}</p>
                      {item.remark && (
                        <p className="text-sm leading-7 text-muted-foreground">{item.remark}</p>
                      )}
                    </div>
                    <Button
                      className="rounded-full px-4"
                      onClick={() => onRecordItemProgress(item.id)}
                      size="sm"
                      type="button"
                      variant={item.id === nowItem?.id ? 'default' : 'outline'}
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      记录这条进展
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <EmptyHint description={`这个${settings.taskLabel}的当前链条里还没有任何${settings.itemLabel}。`} />
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
