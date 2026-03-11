export type GoalType = 'main' | 'maintain'
export type ContextType = 'weekday' | 'weekend'

export interface Goal {
  id: string
  name: string
  type: GoalType
  active: boolean
  currentStage?: string
  createdAt: string
  updatedAt: string
}

export interface NextAction {
  id: string
  goalId: string
  title: string
  isDefault: boolean
  order: number
  createdAt: string
  updatedAt: string
}

export interface ProgressLog {
  id: string
  goalId: string
  date: string
  note: string
  contextType: ContextType
  remark?: string
  createdAt: string
  updatedAt: string
}

export interface ExecutorState {
  goals: Goal[]
  nextActions: NextAction[]
  progressLogs: ProgressLog[]
}
