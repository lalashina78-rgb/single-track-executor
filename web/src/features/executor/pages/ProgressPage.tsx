import type { FormEvent } from 'react'
import { Clock, PenSquare, Trash2 } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { formatDateLabel, inferContextType } from '@/features/executor/store'
import type { ContextType, Goal, NextAction, ProgressLog } from '@/features/executor/types'
import { EmptyHint } from '../components/EmptyHint'
import { CompactTextarea, Field, FieldLabel, inputClassName, textareaClassName } from '../components/form'

export interface ProgressDraft {
  note: string
  date: string
  contextType: ContextType
  remark: string
  completeImmediateAction: boolean
}

interface ProgressPageProps {
  mainGoal?: Goal
  immediateAction?: NextAction
  draft: ProgressDraft
  isEditing: boolean
  progressLogs: ProgressLog[]
  onChange: (patch: Partial<ProgressDraft>) => void
  onSubmit: (event: FormEvent<HTMLFormElement>) => void
  onCancel: () => void
  onEditProgress: (log: ProgressLog) => void
  onDeleteProgress: (logId: string) => void
}

export function ProgressPage({
  mainGoal,
  immediateAction,
  draft,
  isEditing,
  progressLogs,
  onChange,
  onSubmit,
  onCancel,
  onEditProgress,
  onDeleteProgress,
}: ProgressPageProps) {
  return (
    <div className="grid gap-6 xl:grid-cols-[0.95fr_1.05fr]">
      <Card className="rounded-[28px] border-white/70 bg-white/82 shadow-[0_18px_60px_rgba(74,64,52,0.08)]">
        <CardHeader className="space-y-4 pb-4">
          <div className="flex items-center justify-between gap-3">
            <div className="space-y-2">
              <p className="text-xs uppercase tracking-[0.22em] text-primary/50">
                Progress Entry
              </p>
              <CardTitle className="font-display text-3xl">
                {isEditing ? '编辑推进记录' : '记录一次真实推进'}
              </CardTitle>
            </div>
            <Badge variant="outline" className="border-primary/15 bg-[#f8f5ee] text-primary/70">
              {mainGoal?.name ?? '未设置主线'}
            </Badge>
          </div>
          <p className="text-sm leading-7 text-muted-foreground">
            这里不记录你花了多久，只记录你究竟把哪件事往前推了一步。
          </p>
        </CardHeader>
        <CardContent>
          <form className="space-y-5" onSubmit={onSubmit}>
            <Field>
              <FieldLabel>推进内容</FieldLabel>
              <textarea
                className={textareaClassName}
                onChange={(event) => onChange({ note: event.target.value })}
                placeholder={
                  immediateAction?.title
                    ? `默认会从立即行动开始：${immediateAction.title}`
                    : '例如：把首页的下一步动作高亮逻辑接好了'
                }
                required
                value={draft.note}
              />
            </Field>

            {!isEditing && (
              <label className="flex items-start gap-3 rounded-[22px] border border-border/70 bg-[#f9f5ed] p-4">
                <input
                  checked={draft.completeImmediateAction}
                  className="mt-1 h-4 w-4 rounded border-border text-primary focus:ring-primary"
                  onChange={(event) =>
                    onChange({ completeImmediateAction: event.target.checked })
                  }
                  type="checkbox"
                />
                <span className="text-sm leading-7 text-primary">
                  这次推进已经把当前“立即行动”做完。保存后，它会从动作列表中移除，并自动晋升下一条动作。
                </span>
              </label>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <Field>
                <FieldLabel>日期</FieldLabel>
                <input
                  className={inputClassName}
                  onChange={(event) => {
                    const nextDate = event.target.value
                    onChange({
                      date: nextDate,
                      contextType: inferContextType(nextDate),
                    })
                  }}
                  type="date"
                  value={draft.date}
                />
              </Field>

              <Field>
                <FieldLabel>场景类型</FieldLabel>
                <select
                  className={inputClassName}
                  onChange={(event) =>
                    onChange({ contextType: event.target.value as ContextType })
                  }
                  value={draft.contextType}
                >
                  <option value="weekday">工作日</option>
                  <option value="weekend">周末</option>
                </select>
              </Field>
            </div>

            <Field>
              <FieldLabel>备注</FieldLabel>
              <textarea
                className={CompactTextarea({})}
                onChange={(event) => onChange({ remark: event.target.value })}
                placeholder="可选。只在需要补充背景、卡点或上下文时再写。"
                value={draft.remark}
              />
            </Field>

            <div className="flex flex-wrap gap-3">
              <Button className="rounded-full px-5" type="submit">
                {isEditing ? '保存修改' : '保存这次推进'}
              </Button>
              <Button
                className="rounded-full"
                onClick={onCancel}
                type="button"
                variant="outline"
              >
                返回学习日志
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card className="rounded-[28px] border-white/70 bg-white/82 shadow-[0_18px_60px_rgba(74,64,52,0.08)]">
        <CardHeader className="pb-4">
          <div className="flex items-center gap-2 text-primary/75">
            <Clock className="h-4 w-4" />
            <CardTitle className="text-lg">推进记录库</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          {progressLogs.length > 0 ? (
            progressLogs.map((log) => (
              <div
                key={log.id}
                className="rounded-[22px] border border-border/70 bg-[#fdfcf8] p-4"
              >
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
                  <p className="mb-3 text-xs leading-6 text-muted-foreground">
                    备注：{log.remark}
                  </p>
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
              actionLabel="先提交第一条"
              description="这里会显示你最近的推进痕迹。它不是日志堆砌，而是你每周判断主线是否前进的依据。"
            />
          )}
        </CardContent>
      </Card>
    </div>
  )
}
