import { BarChart3, CheckCircle2, Clock, Leaf, Settings2, Target } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  formatDateLabel,
  getWeeklyStats,
  type ProgressBreakdownStats,
} from '@/features/executor/store'
import type { ExecutionItem, ProgressLog, Stage, Task, WorkspaceSettings } from '@/features/executor/types'
import type { MaintainTaskTouchState } from '@/features/executor/useExecutorApp'
import { EmptyHint } from '../components/EmptyHint'
import { StatBar } from '../components/StatBar'

interface DashboardPageProps {
  settings: WorkspaceSettings
  currentTask?: Task
  currentStage?: Stage
  nowItem?: ExecutionItem
  followUpItems: ExecutionItem[]
  maintainTaskTouchStates: MaintainTaskTouchState[]
  progressLogs: ProgressLog[]
  historyStats: ProgressBreakdownStats
  weeklyStats: ReturnType<typeof getWeeklyStats>
  isThreeLevel: boolean
  onOpenProgress: (prefillNote?: string) => void
  onNavigateSettings: () => void
  onToggleMaintainTaskTouch: (taskId: string) => void
}

export function DashboardPage({
  settings,
  currentTask,
  currentStage,
  nowItem,
  followUpItems,
  maintainTaskTouchStates,
  progressLogs,
  historyStats,
  weeklyStats,
  isThreeLevel,
  onOpenProgress,
  onNavigateSettings,
  onToggleMaintainTaskTouch,
}: DashboardPageProps) {
  const recentLogs = progressLogs.slice(0, 2)

  if (!currentTask) {
    return (
      <Card className="overflow-hidden rounded-[32px] border-none bg-[linear-gradient(180deg,rgba(78,93,61,0.96),rgba(97,111,78,0.92))] text-white shadow-[0_24px_80px_rgba(78,93,61,0.35)]">
        <CardHeader className="space-y-4 pb-4">
          <div className="inline-flex w-fit items-center gap-2 rounded-full border border-white/16 bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-white/76">
            <Target className="h-4 w-4" />
            首次启动路径
          </div>
          <div className="grid gap-4 lg:grid-cols-[1.05fr_0.95fr]">
            <div className="space-y-3">
              <CardTitle className="font-display text-3xl sm:text-4xl">
                先把当前核心任务立起来。
              </CardTitle>
              <p className="max-w-xl text-[15px] leading-7 text-white/84">
                先定下当前要推进的 {settings.taskLabel.toLowerCase()}，再补齐
                {isThreeLevel ? settings.stageLabel : '当前链条'} 和 {settings.itemLabel}，
                首页才会变成一个真正可执行的入口。
              </p>
            </div>

            <div className="rounded-[24px] border border-white/14 bg-white/10 p-5">
              <ol className="space-y-2 text-sm leading-7 text-white/84">
                <li>{`1. 创建当前${settings.taskLabel}`}</li>
                {isThreeLevel && <li>{`2. 写下当前${settings.stageLabel}`}</li>}
                <li>{`${isThreeLevel ? '3' : '2'}. 补 3-5 条${settings.itemLabel}`}</li>
              </ol>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Button
            className="rounded-full border-white/20 bg-white/10 text-white hover:bg-white/15"
            onClick={onNavigateSettings}
            type="button"
            variant="outline"
          >
            <Settings2 className="h-4 w-4" />
            去完成设置
          </Button>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[1.18fr_0.82fr]">
      <div className="space-y-6">
        <Card className="rounded-[30px] border-white/70 bg-white/84 shadow-[0_18px_60px_rgba(74,64,52,0.08)]">
          <CardContent className="space-y-6 p-7 sm:p-8">
            <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_240px] lg:items-start">
              <div className="space-y-4">
                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary/58">
                    当前{settings.taskLabel}
                  </p>
                  <CardTitle className="font-display text-4xl text-primary sm:text-[44px] sm:leading-[1.08]">
                    {currentTask.name}
                  </CardTitle>
                </div>

                {isThreeLevel && (
                  <div className="rounded-[24px] border border-border/70 bg-[#f8f4eb] p-4 text-primary">
                    <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary/58">
                      当前{settings.stageLabel}
                    </p>
                    <p className="mt-2 text-sm leading-7">
                      {currentStage?.title?.trim() || `还没有当前${settings.stageLabel}`}
                    </p>
                  </div>
                )}
              </div>

              <div className="rounded-[26px] border border-border/70 bg-[linear-gradient(180deg,rgba(249,245,237,1),rgba(243,238,228,1))] p-5 text-primary">
                <div className="flex items-baseline gap-1 text-primary">
                  <span className="text-base font-semibold">本周累计：</span>
                  <span className="font-display text-[30px] leading-none">
                    {weeklyStats.totalCount}次
                  </span>
                </div>
                <div className="mt-3">
                  <Badge variant={weeklyStats.statusVariant === 'success' ? 'success' : 'outline'}>
                    {weeklyStats.statusText}
                  </Badge>
                </div>
                <div className="mt-4 space-y-2 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-primary/60">工作日</span>
                    <strong>{weeklyStats.weekdayCount}</strong>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-primary/60">周末</span>
                    <strong>{weeklyStats.weekendCount}</strong>
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <div className="rounded-[30px] bg-[linear-gradient(180deg,rgba(78,93,61,0.96),rgba(97,111,78,0.92))] p-6 text-white shadow-[0_18px_60px_rgba(78,93,61,0.24)]">
                {nowItem ? (
                  <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
                    <div className="max-w-xl space-y-1.5">
                      <p className="text-[22px] font-semibold tracking-[0.02em] text-white">
                        现在就做这件事情
                      </p>
                      <p className="text-sm leading-7 text-white/84">{nowItem.title}</p>
                      {nowItem.plannedAt && (
                        <p className="text-xs uppercase tracking-[0.14em] text-white/64">
                          计划时间 {nowItem.plannedAt}
                        </p>
                      )}
                    </div>
                    <Button
                      className="rounded-full bg-white px-5 text-primary hover:bg-white/90"
                      onClick={() => onOpenProgress(nowItem.title)}
                      type="button"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      记录本次进展
                    </Button>
                  </div>
                ) : (
                  <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
                    <div className="max-w-xl space-y-1.5">
                      <p className="text-[22px] font-semibold tracking-[0.02em] text-white">
                        现在就做这件事情
                      </p>
                      <p className="text-sm leading-7 text-white/82">
                        现在还没有当前执行入口。先去设置页补齐 {settings.itemLabel}，再选出唯一的开始点。
                      </p>
                    </div>
                    <Button
                      className="rounded-full border-white/20 bg-white/10 text-white hover:bg-white/15"
                      onClick={onNavigateSettings}
                      type="button"
                      variant="outline"
                    >
                      <Settings2 className="h-4 w-4" />
                      去补{settings.itemLabel}
                    </Button>
                  </div>
                )}
              </div>

              <div className="rounded-[26px] border border-border/70 bg-white/80 p-6">
                <div className="flex items-center gap-2 text-primary/80">
                  <p className="text-[22px] font-semibold text-primary">后续{settings.itemLabel}</p>
                </div>
                <div className="mt-4 space-y-3">
                  {followUpItems.length > 0 ? (
                    followUpItems.map((item, index) => (
                      <div
                        key={item.id}
                        className="rounded-[20px] border border-border/70 bg-[#fdfcf8] px-4 py-3"
                      >
                        <div className="flex flex-col gap-1">
                          <p className="text-[14px] leading-7 text-primary">
                            {`${index + 2}`.padStart(2, '0')} {item.title}
                          </p>
                          {item.plannedAt && (
                            <p className="text-xs tracking-[0.14em] text-muted-foreground">
                              计划时间 {item.plannedAt}
                            </p>
                          )}
                        </div>
                      </div>
                    ))
                  ) : (
                    <EmptyHint
                      actionLabel={`去设置页补${settings.itemLabel}`}
                      description={`当前只有一条“现在就做这件事情”。等它完成后，再补充下一批${settings.itemLabel}。`}
                      onAction={onNavigateSettings}
                    />
                  )}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="space-y-6">
        <Card className="rounded-[28px] border-white/70 bg-white/82 shadow-[0_18px_60px_rgba(74,64,52,0.08)]">
          <CardContent className="space-y-4 p-7">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-primary/75">
                <Leaf className="h-4 w-4" />
                <CardTitle className="text-[22px] leading-none text-primary">继续维持任务</CardTitle>
              </div>
              <p className="text-sm leading-7 text-muted-foreground">
                继续存在，但不需要抢走当前核心任务的注意力
              </p>
            </div>
            {maintainTaskTouchStates.length > 0 ? (
              <div className="space-y-3">
                {maintainTaskTouchStates.map(({ task, touchedToday, weeklyTouchCount, lastTouchedDate }) => (
                  <button
                    className="flex w-full items-center justify-between gap-3 rounded-[20px] border border-border/70 bg-[#fdfcf8] px-4 py-3 text-left transition hover:border-primary/20 hover:bg-white"
                    key={task.id}
                    onClick={() => onToggleMaintainTaskTouch(task.id)}
                    type="button"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-primary">{task.name}</p>
                      <p className="mt-1 text-xs leading-6 text-muted-foreground">
                        {touchedToday
                          ? '今天已经碰过它了，再点一次可取消。'
                          : lastTouchedDate
                            ? `上次触达 ${formatDateLabel(lastTouchedDate)}`
                            : '今天如果只是轻轻维持一下，也可以在这里点一下。'}
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-2">
                      <Badge
                        className="rounded-full px-3 py-1"
                        variant={touchedToday ? 'success' : 'outline'}
                      >
                        {touchedToday ? '今日已触达' : '点一下记今日触达'}
                      </Badge>
                      <span className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
                        本周 {weeklyTouchCount} 天
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            ) : (
              <EmptyHint
                actionLabel="去设置页添加继续维持任务"
                description="如果你有仍想继续维持的方向，可以把它们放在这里，但不要让它们盖过当前核心任务。"
                onAction={onNavigateSettings}
              />
            )}
          </CardContent>
        </Card>

        <Card className="rounded-[28px] border-white/70 bg-white/82 shadow-[0_18px_60px_rgba(74,64,52,0.08)]">
          <CardHeader className="pb-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-primary/75">
                <BarChart3 className="h-4 w-4" />
                <CardTitle className="text-[22px] text-primary">累计进展</CardTitle>
              </div>
              <Badge className="rounded-full px-3 py-1 text-xs" variant="success">
                累计：{historyStats.totalCount}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-5">
            <StatBar
              accentClassName="bg-primary"
              label="工作日"
              total={Math.max(historyStats.totalCount, 1)}
              value={historyStats.weekdayCount}
            />
            <StatBar
              accentClassName="bg-[var(--accent-strong)]"
              label="周末"
              total={Math.max(historyStats.totalCount, 1)}
              value={historyStats.weekendCount}
            />
          </CardContent>
        </Card>

        <Card className="rounded-[28px] border-white/70 bg-white/82 shadow-[0_18px_60px_rgba(74,64,52,0.08)]">
          <CardHeader className="pb-4">
            <div className="flex items-center gap-2 text-primary/75">
              <Clock className="h-4 w-4" />
              <CardTitle className="text-[22px] text-primary">最近进展</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {recentLogs.length > 0 ? (
              recentLogs.map((log) => (
                <div
                  key={log.id}
                  className="rounded-[22px] border border-border/70 bg-[#fdfcf8] p-4"
                >
                  <div className="mb-2 flex items-center justify-between gap-3">
                    <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">
                      {formatDateLabel(log.date)}
                    </p>
                    <Badge variant={log.contextType === 'weekday' ? 'secondary' : 'outline'}>
                      {log.contextType === 'weekday' ? '工作日' : '周末'}
                    </Badge>
                  </div>
                  <p className="text-sm leading-7 text-primary">{log.note}</p>
                </div>
              ))
            ) : (
              <EmptyHint
                actionLabel={nowItem ? '记录第一条进展' : `去设置页补${settings.itemLabel}`}
                description="这里会显示当前核心任务最近两条进展摘要，帮助你快速回到上下文。"
                onAction={() =>
                  nowItem ? onOpenProgress(nowItem.title) : onNavigateSettings()
                }
              />
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
