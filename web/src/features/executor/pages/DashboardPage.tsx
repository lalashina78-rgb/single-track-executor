import { BarChart3, CheckCircle2, Clock, Layers, Leaf, Settings2 } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { formatDateLabel, getWeeklyStats } from '@/features/executor/store'
import type { Goal, NextAction, ProgressLog } from '@/features/executor/types'
import { cn } from '@/lib/utils'
import { EmptyHint } from '../components/EmptyHint'
import { StatBar } from '../components/StatBar'

interface DashboardPageProps {
  mainGoal?: Goal
  immediateAction?: NextAction
  maintainGoals: Goal[]
  mainGoalActions: NextAction[]
  progressLogs: ProgressLog[]
  weeklyStats: ReturnType<typeof getWeeklyStats>
  onOpenProgress: (prefillNote?: string) => void
  onNavigateSettings: () => void
  onEditProgress: (log: ProgressLog) => void
}

export function DashboardPage({
  mainGoal,
  immediateAction,
  maintainGoals,
  mainGoalActions,
  progressLogs,
  weeklyStats,
  onOpenProgress,
  onNavigateSettings,
  onEditProgress,
}: DashboardPageProps) {
  const recentLogs = progressLogs.slice(0, 5)

  return (
    <div className="grid gap-6 xl:grid-cols-[1.3fr_0.9fr]">
      <div className="space-y-6">
        <Card className="overflow-hidden rounded-[28px] border-none bg-[linear-gradient(180deg,rgba(78,93,61,0.96),rgba(97,111,78,0.92))] text-white shadow-[0_24px_80px_rgba(78,93,61,0.35)]">
          <CardHeader className="space-y-4 pb-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Badge className="border-none bg-white/16 text-white" variant="outline">
                当前主线
              </Badge>
              <span className="text-xs uppercase tracking-[0.24em] text-white/60">
                学习主战场
              </span>
            </div>
            <div className="space-y-3">
              <CardTitle className="font-display text-3xl sm:text-4xl">
                {mainGoal?.name ?? '先在设置页建立你的主线'}
              </CardTitle>
              <div className="rounded-[24px] border border-white/12 bg-white/10 p-4 text-sm leading-7 text-white/82">
                <p className="mb-1 text-xs uppercase tracking-[0.24em] text-white/55">
                  当前阶段目标
                </p>
                <p>
                  {mainGoal?.currentStage?.trim()
                    ? mainGoal.currentStage
                    : '这一块还空着，建议先写一条本阶段要交付的结果。'}
                </p>
              </div>
            </div>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-[1.1fr_0.9fr]">
            <div className="rounded-[24px] bg-white/10 p-4">
              <p className="mb-3 text-xs uppercase tracking-[0.22em] text-white/55">
                立即行动
              </p>
              {immediateAction ? (
                <div className="space-y-4">
                  <p className="text-lg leading-8 text-white">{immediateAction.title}</p>
                  <Button
                    className="rounded-full bg-white px-5 text-primary hover:bg-white/90"
                    onClick={() => onOpenProgress(immediateAction.title)}
                    type="button"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    以这条开始记录
                  </Button>
                </div>
              ) : (
                <div className="space-y-4">
                  <p className="text-sm leading-7 text-white/78">
                    目前没有下一步动作。去设置页补充 3-5 条动作，让“今晚先做什么”变得可见。
                  </p>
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

            <div className="rounded-[24px] bg-[linear-gradient(180deg,rgba(246,241,232,0.96),rgba(247,244,238,0.82))] p-4 text-primary">
              <p className="mb-3 text-xs uppercase tracking-[0.22em] text-primary/45">
                本周观察
              </p>
              <div className="space-y-3">
                <div className="flex items-end gap-2">
                  <span className="font-display text-5xl">{weeklyStats.totalCount}</span>
                  <span className="pb-2 text-sm text-primary/55">次推进</span>
                </div>
                <div className="space-y-2 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-primary/60">工作日</span>
                    <strong>{weeklyStats.weekdayCount}</strong>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-primary/60">周末</span>
                    <strong>{weeklyStats.weekendCount}</strong>
                  </div>
                </div>
                <Badge className="w-fit" variant={weeklyStats.statusVariant}>
                  {weeklyStats.statusText}
                </Badge>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr]">
          <Card className="rounded-[28px] border-white/70 bg-white/80 shadow-[0_18px_60px_rgba(74,64,52,0.08)]">
            <CardHeader className="pb-4">
              <div className="flex items-center gap-2 text-primary/75">
                <Layers className="h-4 w-4" />
                <CardTitle className="text-lg">下一步动作列表</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {mainGoalActions.length > 0 ? (
                mainGoalActions.map((action, index) => (
                  <div
                    key={action.id}
                    className={cn(
                      'rounded-[22px] border p-4 transition',
                      action.isDefault
                        ? 'border-primary/20 bg-[linear-gradient(135deg,rgba(241,238,228,1),rgba(240,244,233,0.92))]'
                        : 'border-border/70 bg-[#fdfcf8]',
                    )}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="mb-2 flex items-center gap-2">
                          <span className="text-xs uppercase tracking-[0.2em] text-muted-foreground">
                            {`${index + 1}`.padStart(2, '0')}
                          </span>
                          {action.isDefault && <Badge variant="success">立即行动</Badge>}
                        </div>
                        <p className="text-sm leading-7 text-primary">{action.title}</p>
                      </div>
                      <Button
                        className="rounded-full"
                        onClick={() => onOpenProgress(action.title)}
                        size="sm"
                        type="button"
                        variant="ghost"
                      >
                        记录
                      </Button>
                    </div>
                  </div>
                ))
              ) : (
                <EmptyHint
                  actionLabel="去设置页创建动作"
                  description="现在还没有下一步动作。先补一组 3-5 条动作，主页的执行入口才会成立。"
                  onAction={onNavigateSettings}
                />
              )}
            </CardContent>
          </Card>

          <Card className="rounded-[28px] border-white/70 bg-white/80 shadow-[0_18px_60px_rgba(74,64,52,0.08)]">
            <CardHeader className="pb-4">
              <div className="flex items-center gap-2 text-primary/75">
                <Clock className="h-4 w-4" />
                <CardTitle className="text-lg">最近推进</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {recentLogs.length > 0 ? (
                recentLogs.map((log) => (
                  <button
                    key={log.id}
                    className="w-full rounded-[22px] border border-border/70 bg-[#fdfcf8] p-4 text-left transition hover:border-primary/20 hover:bg-white"
                    onClick={() => onEditProgress(log)}
                    type="button"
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
                    {log.remark && (
                      <p className="mt-2 text-xs leading-6 text-muted-foreground">
                        备注：{log.remark}
                      </p>
                    )}
                  </button>
                ))
              ) : (
                <EmptyHint
                  actionLabel="写下第一条推进"
                  description="还没有推进记录。哪怕只推进了一小步，也先把痕迹留下来。"
                  onAction={() => onOpenProgress(immediateAction?.title)}
                />
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <div className="space-y-6">
        <Card className="rounded-[28px] border-white/70 bg-white/80 shadow-[0_18px_60px_rgba(74,64,52,0.08)]">
          <CardHeader className="pb-4">
            <div className="flex items-center gap-2 text-primary/75">
              <BarChart3 className="h-4 w-4" />
              <CardTitle className="text-lg">本周推进切片</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-5">
            <StatBar
              accentClassName="bg-primary"
              label="工作日触达"
              total={Math.max(weeklyStats.totalCount, 1)}
              value={weeklyStats.weekdayCount}
            />
            <StatBar
              accentClassName="bg-[var(--accent-strong)]"
              label="周末补债"
              total={Math.max(weeklyStats.totalCount, 1)}
              value={weeklyStats.weekendCount}
            />
            <div className="rounded-[22px] bg-[linear-gradient(180deg,rgba(245,241,234,1),rgba(250,248,242,0.92))] p-4 text-sm leading-7 text-muted-foreground">
              这部分只回答一个问题：这周的推进是否已经回到工作日，而不是把责任继续压给周末。
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-[28px] border-white/70 bg-white/80 shadow-[0_18px_60px_rgba(74,64,52,0.08)]">
          <CardHeader className="pb-4">
            <div className="flex items-center gap-2 text-primary/75">
              <Leaf className="h-4 w-4" />
              <CardTitle className="text-lg">维持项</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            {maintainGoals.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {maintainGoals.map((goal) => (
                  <span
                    key={goal.id}
                    className="rounded-full border border-border/80 bg-[#f7f2ea] px-3 py-2 text-xs tracking-[0.08em] text-muted-foreground"
                  >
                    {goal.name}
                  </span>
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
      </div>
    </div>
  )
}
