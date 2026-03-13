import type { ContextType } from '@/features/executor/types'

export interface ProgressDraft {
  note: string
  date: string
  contextType: ContextType
  remark: string
  completeImmediateAction: boolean
}
