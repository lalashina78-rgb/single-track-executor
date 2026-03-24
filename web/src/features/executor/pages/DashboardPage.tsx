import { BarChart3, CheckCircle2, Clock, Leaf, Plus, Settings2, Sprout, Target } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { cn } from '@/lib/utils'
import {
  formatDateLabel,
  getWeeklyStats,
  type ProgressBreakdownStats,
} from '@/features/executor/store'
import type { ExecutionItem, ProgressLog, Stage, Task, WorkspaceSettings } from '@/features/executor/types'
import type { MaintainTaskTouchState } from '@/features/executor/useExecutorApp'
import { EmptyHint } from '../components/EmptyHint'
import { EmptyStatePanel } from '../components/EmptyStatePanel'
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
  onOpenMaintainTask: (taskId: string) => void
  onToggleMaintainTaskTouch: (taskId: string) => void
}

function getMaintainTaskStatusLabel(touchedToday: boolean, lastTouchedDate?: string) {
  if (touchedToday) {
    return '今天已触达'
  }

  if (lastTouchedDate) {
    return `上次触达 ${formatDateLabel(lastTouchedDate)}`
  }

  return '还没有触达记录'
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
  onOpenMaintainTask,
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
          <div className="grid gap-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(260px,0.7fr)]">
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
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1.3fr)_minmax(320px,0.7fr)]">
      <div className="space-y-6">
        <Card className="rounded-[30px] border-white/70 bg-white/84 shadow-[0_18px_60px_rgba(74,64,52,0.08)]">
          <CardContent className="space-y-6 p-7 sm:p-8">
            <div className="grid gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(240px,0.7fr)] lg:items-start">
              <div className="space-y-4">
                <div className="flex items-center gap-2 text-primary/75">
                  <Target className="h-4 w-4" />
                  <CardTitle className="text-[22px] leading-none text-primary">
                    {currentTask.name}
                  </CardTitle>
                </div>

                {isThreeLevel && (
                  <p
                    className="max-w-[32rem] text-sm leading-7 text-muted-foreground"
                    style={{
                      display: '-webkit-box',
                      WebkitBoxOrient: 'vertical',
                      WebkitLineClamp: 2,
                      overflow: 'hidden',
                    }}
                  >
                    <span className="font-semibold text-primary">当前阶段：</span>
                    {currentStage?.title?.trim() || `还没有当前${settings.stageLabel}`}
                  </p>
                )}
              </div>

              <div className="rounded-[20px] border border-border/20 bg-[linear-gradient(180deg,rgba(249,245,237,1),rgba(243,238,228,1))] px-6 py-2 text-primary">
                <div className="grid items-center gap-4 sm:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
                  <div className="flex flex-col items-center justify-center text-center">
                    <span className="text-[22px] font-semibold leading-none text-primary">
                      {weeklyStats.totalCount}
                    </span>
                    <span className="text-sm font-medium leading-7 text-muted-foreground">
                      本周累计
                    </span>
                  </div>
                  <div className="space-y-0">
                    <div className="grid grid-cols-[1fr_auto] items-center gap-4">
                      <span className="text-sm font-medium leading-7 text-muted-foreground">
                        工作日
                      </span>
                      <strong className="text-sm font-medium leading-7 text-muted-foreground">
                        {weeklyStats.weekdayCount}
                      </strong>
                    </div>
                    <div className="grid grid-cols-[1fr_auto] items-center gap-4">
                      <span className="text-sm font-medium leading-7 text-muted-foreground">
                        周末
                      </span>
                      <strong className="text-sm font-medium leading-7 text-muted-foreground">
                        {weeklyStats.weekendCount}
                      </strong>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <div className="rounded-[30px] bg-[linear-gradient(180deg,rgba(78,93,61,0.96),rgba(97,111,78,0.92))] p-6 text-white shadow-[0_18px_60px_rgba(78,93,61,0.24)]">
                {nowItem ? (
                  <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
                    <div className="max-w-xl space-y-3">
                      <p className="text-sm font-semibold uppercase tracking-[0.18em] text-white/68">
                        现在就做这件事情
                      </p>
                      <p className="text-[28px] font-semibold leading-[1.28] tracking-[0.01em] text-white sm:text-[34px]">
                        {nowItem.title}
                      </p>
                      {nowItem.remark && (
                        <p className="text-sm leading-7 text-white/72">
                          {nowItem.remark}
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
                  <div className="space-y-4">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <p className="text-sm font-semibold uppercase tracking-[0.18em] text-white/68">
                        现在就做这件事情
                      </p>
                      <Button
                        className="self-start rounded-full border-white/20 bg-white/10 text-white hover:bg-white/15 sm:self-auto"
                        onClick={onNavigateSettings}
                        type="button"
                        variant="outline"
                      >
                        <Plus className="h-4 w-4" />
                        添加执行事项
                      </Button>
                    </div>
                    <EmptyStatePanel
                      className="py-8"
                      icon={Sprout}
                      layout="centered"
                      title="暂无执行事项"
                      tone="inverse"
                    />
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
                          {item.remark && (
                            <p className="text-sm leading-7 text-muted-foreground">
                              {item.remark}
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
        <Card className="rounded-[28px] border-white/70 bg-white/78 shadow-[0_16px_48px_rgba(74,64,52,0.07)]">
          <CardContent className="space-y-5 p-7">
            <div className="flex items-center gap-2 text-primary/75">
              <Leaf className="h-4 w-4" />
              <CardTitle className="text-[22px] leading-none text-primary">继续维持任务</CardTitle>
            </div>
            {maintainTaskTouchStates.length > 0 ? (
              <div className="space-y-2.5">
                {maintainTaskTouchStates.map(({ task, touchedToday, weeklyTouchCount, lastTouchedDate }) => (
                  <div
                    aria-label={`打开${task.name}的事项列表`}
                    className={cn(
                      'group grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-[20px] border px-4 py-3 text-left transition duration-200',
                      touchedToday
                        ? 'border-primary/10 bg-[linear-gradient(180deg,rgba(250,248,242,0.9),rgba(245,240,231,0.96))] shadow-[inset_0_1px_0_rgba(255,255,255,0.55)] hover:border-primary/14 hover:bg-[linear-gradient(180deg,rgba(252,250,245,0.94),rgba(246,241,234,0.98))]'
                        : 'border-transparent bg-[linear-gradient(180deg,rgba(249,246,239,0.86),rgba(252,250,245,0.92))] hover:border-primary/10 hover:bg-white hover:shadow-[0_10px_24px_rgba(91,78,62,0.06)]',
                    )}
                    key={task.id}
                    onClick={() => onOpenMaintainTask(task.id)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault()
                        onOpenMaintainTask(task.id)
                      }
                    }}
                    role="button"
                    tabIndex={0}
                  >
                    <div className="min-w-0 space-y-2">
                      <div className="flex items-center gap-2">
                        <p
                          className={cn(
                            'truncate text-[15px] font-semibold',
                            touchedToday ? 'text-primary/86' : 'text-primary',
                          )}
                        >
                          {task.name}
                        </p>
                      </div>
                      <div
                        className={cn(
                          'flex flex-wrap items-center gap-x-3 gap-y-1 text-xs',
                          touchedToday ? 'text-primary/58' : 'text-muted-foreground',
                        )}
                      >
                        <span>{getMaintainTaskStatusLabel(touchedToday, lastTouchedDate)}</span>
                        <span className="text-primary/35">·</span>
                        <span>{`本周 ${weeklyTouchCount} 次`}</span>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center">
                      <Button
                        className={cn(
                          'rounded-full px-3.5 py-1.5 text-[12px] font-medium transition',
                          touchedToday
                            ? 'border-primary/12 bg-[rgba(82,96,62,0.06)] text-primary/72 shadow-none'
                            : 'border-primary/18 bg-white/72 text-primary group-hover:bg-white',
                        )}
                        onClick={(event) => {
                          event.stopPropagation()
                          onToggleMaintainTaskTouch(task.id)
                        }}
                        size="sm"
                        type="button"
                        variant="outline"
                      >
                        {touchedToday ? '今日已记' : '今日触达'}
                      </Button>
                    </div>
                  </div>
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
