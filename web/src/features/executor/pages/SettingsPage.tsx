import { AlertTriangle, ArrowDown, ArrowUp, Plus, RotateCcw, Trash2 } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import type { Goal, NextAction } from '@/features/executor/types'
import { EmptyHint } from '../components/EmptyHint'
import { Field, FieldLabel, inputClassName, textareaClassName } from '../components/form'
import { cn } from '@/lib/utils'

interface SettingsPageProps {
  mainGoal?: Goal
  activeMainGoals: Goal[]
  maintainGoals: Goal[]
  mainGoalActions: NextAction[]
  newMainGoalName: string
  newMaintainGoalName: string
  newActionTitle: string
  onUpdateCurrentMainGoal: (patch: Partial<Goal>) => void
  onActivateMainGoal: (goalId: string) => void
  onCreateMainGoal: () => void
  onSetNewMainGoalName: (name: string) => void
  onCreateMaintainGoal: () => void
  onSetNewMaintainGoalName: (name: string) => void
  onUpdateMaintainGoal: (goalId: string, name: string) => void
  onDeleteMaintainGoal: (goalId: string) => void
  onAddAction: () => void
  onSetNewActionTitle: (title: string) => void
  onUpdateAction: (actionId: string, title: string) => void
  onDeleteAction: (actionId: string) => void
  onSetImmediateAction: (actionId: string) => void
  onMoveAction: (actionId: string, direction: 'up' | 'down') => void
  onResetSeedData: () => void
}

export function SettingsPage({
  mainGoal,
  activeMainGoals,
  maintainGoals,
  mainGoalActions,
  newMainGoalName,
  newMaintainGoalName,
  newActionTitle,
  onUpdateCurrentMainGoal,
  onActivateMainGoal,
  onCreateMainGoal,
  onSetNewMainGoalName,
  onCreateMaintainGoal,
  onSetNewMaintainGoalName,
  onUpdateMaintainGoal,
  onDeleteMaintainGoal,
  onAddAction,
  onSetNewActionTitle,
  onUpdateAction,
  onDeleteAction,
  onSetImmediateAction,
  onMoveAction,
  onResetSeedData,
}: SettingsPageProps) {
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1fr]">
      <div className="space-y-6">
        <Card className="rounded-[28px] border-white/70 bg-white/82 shadow-[0_18px_60px_rgba(74,64,52,0.08)]">
          <CardHeader className="pb-4">
            <CardTitle className="font-display text-3xl">主线设置</CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            <Field>
              <FieldLabel>当前主线名称</FieldLabel>
              <input
                className={inputClassName}
                onChange={(event) => onUpdateCurrentMainGoal({ name: event.target.value })}
                placeholder="例如：Vibe Coding"
                value={mainGoal?.name ?? ''}
              />
            </Field>
            <Field>
              <FieldLabel>当前阶段目标</FieldLabel>
              <textarea
                className={cn(textareaClassName, 'min-h-[96px]')}
                onChange={(event) =>
                  onUpdateCurrentMainGoal({ currentStage: event.target.value })
                }
                placeholder="这一阶段要拿到什么可见结果？"
                value={mainGoal?.currentStage ?? ''}
              />
            </Field>
            <div className="space-y-3">
              <FieldLabel>已有主线</FieldLabel>
              {activeMainGoals.map((goal) => (
                <div
                  key={goal.id}
                  className="flex items-center justify-between gap-3 rounded-[20px] border border-border/70 bg-[#fdfcf8] px-4 py-3"
                >
                  <div>
                    <p className="text-sm text-primary">{goal.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {goal.currentStage?.trim() || '还没有当前阶段目标'}
                    </p>
                  </div>
                  {goal.active ? (
                    <Badge variant="success">当前主线</Badge>
                  ) : (
                    <Button
                      className="rounded-full"
                      onClick={() => onActivateMainGoal(goal.id)}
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
            <div className="flex gap-3">
              <input
                className={inputClassName}
                onChange={(event) => onSetNewMainGoalName(event.target.value)}
                placeholder="新增一个新的主线目标"
                value={newMainGoalName}
              />
              <Button className="rounded-full px-5" onClick={onCreateMainGoal} type="button">
                <Plus className="h-4 w-4" />
                新建
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-[28px] border-white/70 bg-white/82 shadow-[0_18px_60px_rgba(74,64,52,0.08)]">
          <CardHeader className="pb-4">
            <CardTitle className="text-lg">维持项管理</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {maintainGoals.map((goal) => (
              <div
                key={goal.id}
                className="flex items-center gap-3 rounded-[20px] border border-border/70 bg-[#fdfcf8] p-3"
              >
                <input
                  className={cn(inputClassName, 'bg-transparent')}
                  onChange={(event) => onUpdateMaintainGoal(goal.id, event.target.value)}
                  value={goal.name}
                />
                <Button
                  className="rounded-full"
                  onClick={() => onDeleteMaintainGoal(goal.id)}
                  size="sm"
                  type="button"
                  variant="ghost"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            ))}
            <div className="flex gap-3">
              <input
                className={inputClassName}
                onChange={(event) => onSetNewMaintainGoalName(event.target.value)}
                placeholder="新增一个维持项"
                value={newMaintainGoalName}
              />
              <Button
                className="rounded-full px-5"
                onClick={onCreateMaintainGoal}
                type="button"
              >
                <Plus className="h-4 w-4" />
                添加
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-[28px] border-[#d8b8a8] bg-[linear-gradient(180deg,rgba(255,248,244,0.96),rgba(252,244,239,0.9))] shadow-[0_18px_60px_rgba(122,78,57,0.08)]">
          <CardHeader className="space-y-2 pb-4">
            <div className="flex items-center gap-2 text-[#8c5a46]">
              <AlertTriangle className="h-4 w-4" />
              <CardTitle className="text-lg">危险操作</CardTitle>
            </div>
            <p className="text-sm leading-7 text-[#8f6f62]">
              这里只保留演示用途的重置入口。它会用 seed data 覆盖当前本地数据，不适合放在首页的主操作区。
            </p>
          </CardHeader>
          <CardContent className="flex flex-wrap items-center justify-between gap-3">
            <p className="max-w-lg text-sm leading-7 text-[#7e6155]">
              如果你想回到可演示状态，再执行重置。真实使用时建议不要频繁触发这个动作。
            </p>
            <Button
              className="rounded-full border-[#d8b8a8] bg-white/80 text-[#8c5a46] hover:bg-white"
              onClick={onResetSeedData}
              type="button"
              variant="outline"
            >
              <RotateCcw className="h-4 w-4" />
              重置 seed data
            </Button>
          </CardContent>
        </Card>
      </div>

      <Card className="rounded-[28px] border-white/70 bg-white/82 shadow-[0_18px_60px_rgba(74,64,52,0.08)]">
        <CardHeader className="space-y-2 pb-4">
          <CardTitle className="text-lg">下一步动作管理</CardTitle>
          <p className="text-sm leading-7 text-muted-foreground">
            保持在 3-5 条最稳。立即行动永远只能有一条，它是首页最明显的开始点。
          </p>
        </CardHeader>
        <CardContent className="space-y-3">
          {mainGoalActions.length > 0 ? (
            mainGoalActions.map((action, index) => (
              <div
                key={action.id}
                className="rounded-[22px] border border-border/70 bg-[#fdfcf8] p-4"
              >
                <div className="mb-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <span className="text-xs uppercase tracking-[0.18em] text-muted-foreground">
                      {`${index + 1}`.padStart(2, '0')}
                    </span>
                    {action.isDefault && <Badge variant="success">立即行动</Badge>}
                  </div>
                  <div className="flex items-center gap-1">
                    <Button
                      className="rounded-full"
                      onClick={() => onMoveAction(action.id, 'up')}
                      size="sm"
                      type="button"
                      variant="ghost"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      className="rounded-full"
                      onClick={() => onMoveAction(action.id, 'down')}
                      size="sm"
                      type="button"
                      variant="ghost"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
                <input
                  className={inputClassName}
                  onChange={(event) => onUpdateAction(action.id, event.target.value)}
                  value={action.title}
                />
                <div className="mt-3 flex flex-wrap gap-2">
                  {!action.isDefault && (
                    <Button
                      className="rounded-full"
                      onClick={() => onSetImmediateAction(action.id)}
                      size="sm"
                      type="button"
                      variant="outline"
                    >
                      设为立即行动
                    </Button>
                  )}
                  <Button
                    className="rounded-full"
                    onClick={() => onDeleteAction(action.id)}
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
            <EmptyHint description="还没有下一步动作。建议先写出 3 条能在今晚立刻开始的具体动作。" />
          )}

          <div className="flex gap-3 pt-2">
            <input
              className={inputClassName}
              onChange={(event) => onSetNewActionTitle(event.target.value)}
              placeholder="新增一个下一步动作"
              value={newActionTitle}
            />
            <Button className="rounded-full px-5" onClick={onAddAction} type="button">
              <Plus className="h-4 w-4" />
              添加
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
