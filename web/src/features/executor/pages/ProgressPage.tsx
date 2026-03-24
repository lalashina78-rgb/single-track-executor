import { ArrowRight, Clock, PenSquare, Plus, Target, Trash2 } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { formatDateLabel } from '@/features/executor/store'
import type { ProgressLog, Task, WorkspaceSettings } from '@/features/executor/types'
import { EmptyHint } from '../components/EmptyHint'

interface ProgressPageProps {
  settings: WorkspaceSettings
  currentTask?: Task
  progressLogs: ProgressLog[]
  onOpenProgress: () => void
  onEditProgress: (log: ProgressLog) => void
  onDeleteProgress: (logId: string) => void
  onNavigateSettings: () => void
}

export function ProgressPage({
  settings,
  currentTask,
  progressLogs,
  onOpenProgress,
  onEditProgress,
  onDeleteProgress,
  onNavigateSettings,
}: ProgressPageProps) {
  if (!currentTask) {
    return (
      <Card className="rounded-[28px] border-white/70 bg-white/84 shadow-[0_18px_60px_rgba(74,64,52,0.08)]">
        <CardHeader className="space-y-4 pb-4">
          <div className="inline-flex w-fit items-center gap-2 rounded-full border border-primary/10 bg-[#f6f1e8] px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-primary/72">
            <Target className="h-3.5 w-3.5" />
            先完成启动设置
          </div>
          <div className="space-y-2">
            <CardTitle className="font-display text-3xl">还不能直接记录本次进展</CardTitle>
            <p className="max-w-2xl text-[15px] leading-7 text-muted-foreground">
              先建立当前{settings.taskLabel}，系统才能把这次进展静默绑定到正确对象上。完成下面两三步后，记录入口就会恢复。
            </p>
          </div>
        </CardHeader>
        <CardContent className="grid gap-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(280px,0.7fr)]">
          <div className="rounded-[24px] border border-primary/10 bg-[linear-gradient(180deg,rgba(245,239,228,0.96),rgba(253,250,244,0.92))] p-5">
            <ol className="space-y-3 text-sm leading-7 text-primary">
              <li>{`1. 在设置页创建一个当前${settings.taskLabel}。`}</li>
              {settings.hierarchyMode === 'three_level' && (
                <li>{`2. 写下一个当前${settings.stageLabel}。`}</li>
              )}
              <li>{`${settings.hierarchyMode === 'three_level' ? '3' : '2'}. 补 3-5 条${settings.itemLabel}，并选出当前要做的一条。`}</li>
            </ol>
          </div>

          <div className="flex flex-col justify-between gap-4 rounded-[24px] border border-border/70 bg-[#fcfaf5] p-5">
            <div className="space-y-2">
              <p className="text-sm font-medium text-primary">为什么要先做这一步</p>
              <p className="text-sm leading-7 text-muted-foreground">
                这个产品的核心是围绕单一当前链条记录真实进展。如果没有当前{settings.taskLabel}，继续填写只会让记录失去归属，也会让周统计失真。
              </p>
            </div>
            <Button className="w-fit rounded-full px-5" onClick={onNavigateSettings} type="button">
              去设置当前{settings.taskLabel}
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="rounded-[28px] border-white/70 bg-white/82 shadow-[0_18px_60px_rgba(74,64,52,0.08)]">
      <CardHeader className="pb-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-primary/75">
            <Clock className="h-4 w-4" />
            <CardTitle className="text-[22px] text-primary">进展记录</CardTitle>
            <Badge className="border-primary/15 bg-[#f8f5ee] text-primary/70" variant="outline">
              {currentTask.name}
            </Badge>
          </div>
          <Button className="rounded-full px-5" onClick={onOpenProgress} type="button">
            <Plus className="h-4 w-4" />
            记录本次进展
          </Button>
        </div>
      </CardHeader>

      <CardContent className="space-y-3">
        {progressLogs.length > 0 ? (
          progressLogs.map((log) => (
            <div key={log.id} className="rounded-[22px] border border-border/70 bg-[#fdfcf8] p-4">
              <div className="mb-3 flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">
                    {formatDateLabel(log.date)}
                  </p>
                  <p className="mt-2 text-sm leading-7 text-primary">{log.note}</p>
                </div>
                <Badge variant={log.contextType === 'weekday' ? 'secondary' : 'outline'}>
                  {log.contextType === 'weekday' ? '工作日' : '周末'}
                </Badge>
              </div>
              {log.remark && (
                <p className="mb-3 text-xs leading-6 text-muted-foreground">备注：{log.remark}</p>
              )}
              <div className="flex flex-wrap gap-2">
                <Button
                  className="rounded-full"
                  onClick={() => onEditProgress(log)}
                  size="sm"
                  type="button"
                  variant="outline"
                >
                  <PenSquare className="h-3.5 w-3.5" />
                  编辑
                </Button>
                <Button
                  className="rounded-full"
                  onClick={() => onDeleteProgress(log.id)}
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
          <EmptyHint
            actionLabel="记录第一条进展"
            description={`这里会显示你最近的进展痕迹。它不是日志堆砌，而是你每周判断当前${settings.taskLabel}是否真的往前走了的依据。`}
            onAction={onOpenProgress}
          />
        )}
      </CardContent>
    </Card>
  )
}
