import { BarChart3, CheckCircle2, Clock, Leaf, Settings2, Target } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  formatDateLabel,
  getWeeklyStats,
  type ProgressBreakdownStats,
} from '@/features/executor/store'
import type { Goal, NextAction, ProgressLog } from '@/features/executor/types'
import { EmptyHint } from '../components/EmptyHint'
import { StatBar } from '../components/StatBar'

interface DashboardPageProps {
  mainGoal?: Goal
  immediateAction?: NextAction
  followUpActions: NextAction[]
  maintainGoals: Goal[]
  progressLogs: ProgressLog[]
  historyStats: ProgressBreakdownStats
  weeklyStats: ReturnType<typeof getWeeklyStats>
  onOpenProgress: (prefillNote?: string) => void
  onNavigateSettings: () => void
}

export function DashboardPage({
  mainGoal,
  immediateAction,
  followUpActions,
  maintainGoals,
  progressLogs,
  historyStats,
  weeklyStats,
  onOpenProgress,
  onNavigateSettings,
}: DashboardPageProps) {
  const recentLogs = progressLogs.slice(0, 2)

  if (!mainGoal) {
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
                先把本周唯一主线立起来。
              </CardTitle>
              <p className="max-w-xl text-[15px] leading-7 text-white/84">
                首页应该只服务一件事：让你不用重新想“我现在最该推进什么”。先把主线、阶段目标和动作补齐，后面的记录才有意义。
              </p>
            </div>

            <div className="rounded-[24px] border border-white/14 bg-white/10 p-5">
              <ol className="space-y-2 text-sm leading-7 text-white/84">
                <li>1. 创建当前主线</li>
                <li>2. 写下本阶段目标</li>
                <li>3. 补 3-5 条下一步动作</li>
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
              <div className="space-y-3">
                <CardTitle className="font-display text-4xl text-primary sm:text-[44px] sm:leading-[1.08]">
                  {mainGoal.name}
                </CardTitle>
                <p className="max-w-xl text-[15px] leading-7 text-muted-foreground">
                  {mainGoal.currentStage?.trim()
                    ? mainGoal.currentStage
                    : '这一块还空着，建议先写一条本阶段要交付的结果。'}
                </p>
              </div>

              <div className="rounded-[26px] border border-border/70 bg-[linear-gradient(180deg,rgba(249,245,237,1),rgba(243,238,228,1))] p-5 text-primary">
                <div className="flex items-baseline gap-1 text-primary">
                  <span className="text-base font-semibold">本周累计：</span>
                  <span className="font-display text-[30px] leading-none">
                    {weeklyStats.totalCount}次
                  </span>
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
                {immediateAction ? (
                  <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
                    <div className="max-w-xl space-y-1.5">
                      <p className="text-[22px] font-semibold tracking-[0.02em] text-white">
                        立即行动
                      </p>
                      <p className="text-sm leading-7 text-white/84">{immediateAction.title}</p>
                    </div>
                    <Button
                      className="rounded-full bg-white px-5 text-primary hover:bg-white/90"
                      onClick={() => onOpenProgress(immediateAction.title)}
                      type="button"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      记录本次推进
                    </Button>
                  </div>
                ) : (
                  <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
                    <div className="max-w-xl space-y-1.5">
                      <p className="text-[22px] font-semibold tracking-[0.02em] text-white">
                        立即行动
                      </p>
                      <p className="text-sm leading-7 text-white/82">
                        现在还没有立即行动。先去设置页补充 3-5 条动作，再指定唯一的开始点。
                      </p>
                    </div>
                    <Button
                      className="rounded-full border-white/20 bg-white/10 text-white hover:bg-white/15"
                      onClick={onNavigateSettings}
                      type="button"
                      variant="outline"
                    >
                      <Settings2 className="h-4 w-4" />
                      去补动作
                    </Button>
                  </div>
                )}
              </div>

              <div className="rounded-[26px] border border-border/70 bg-white/80 p-6">
                <div className="flex items-center gap-2 text-primary/80">
                  <p className="text-[22px] font-semibold text-primary">后续动作</p>
                </div>
                <div className="mt-4 space-y-3">
                  {followUpActions.length > 0 ? (
                    followUpActions.map((action, index) => (
                      <div
                        key={action.id}
                        className="rounded-[20px] border border-border/70 bg-[#fdfcf8] px-4 py-3"
                      >
                        <p className="text-[14px] leading-7 text-primary">
                          {`${index + 2}`.padStart(2, '0')} {action.title}
                        </p>
                      </div>
                    ))
                  ) : (
                    <EmptyHint
                      actionLabel="去设置页补动作"
                      description="当前只有一条立即行动。等它完成后，再补充下一批后续动作。"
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
                <CardTitle className="text-[22px] leading-none text-primary">维持项</CardTitle>
              </div>
              <p className="text-sm leading-7 text-muted-foreground">
                继续存在，但不需过多关注
              </p>
            </div>
            {maintainGoals.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {maintainGoals.map((goal) => (
                  <Badge
                    className="rounded-full border-border/80 bg-[#f7f2ea] px-3 py-2 text-xs tracking-[0.08em] text-muted-foreground"
                    key={goal.id}
                    variant="outline"
                  >
                    {goal.name}
                  </Badge>
                ))}
              </div>
            ) : (
              <EmptyHint
                actionLabel="去设置页添加维持项"
                description="如果你有仍想维持的方向，可以把它们留在这里，但不要让它们盖过主线。"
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
                <CardTitle className="text-[22px] text-primary">累计推进</CardTitle>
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
              <CardTitle className="text-[22px] text-primary">最近推进</CardTitle>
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
                actionLabel={immediateAction ? '记录第一条推进' : '去设置页补动作'}
                description="这里会显示当前主线最近两条推进摘要，帮助你快速回到上下文。"
                onAction={() =>
                  immediateAction ? onOpenProgress(immediateAction.title) : onNavigateSettings()
                }
              />
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
