export type ContextType = 'weekday' | 'weekend'
export type HierarchyMode = 'two_level' | 'three_level'
export type LabelPresetId =
  | 'task_stage_item'
  | 'project_milestone_next'
  | 'direction_module_practice'
  | 'custom'
export type StageKind = 'system' | 'user'

export interface WorkspaceSettings {
  hierarchyMode: HierarchyMode
  labelPresetId: LabelPresetId
  taskLabel: string
  stageLabel: string
  itemLabel: string
  createdAt: string
  updatedAt: string
}

export interface Task {
  id: string
  name: string
  activeStageId?: string
  createdAt: string
  updatedAt: string
}

export interface Stage {
  id: string
  taskId: string
  title: string
  kind: StageKind
  active: boolean
  order: number
  createdAt: string
  updatedAt: string
}

export interface ExecutionItem {
  id: string
  taskId: string
  stageId: string
  title: string
  plannedAt?: string
  isNow: boolean
  order: number
  createdAt: string
  updatedAt: string
}

export interface ProgressLog {
  id: string
  taskId: string
  stageId?: string
  executionItemId?: string
  date: string
  note: string
  contextType: ContextType
  remark?: string
  createdAt: string
  updatedAt: string
}

export interface MaintainTouchLog {
  id: string
  taskId: string
  date: string
  createdAt: string
  updatedAt: string
}

export interface ExecutorState {
  settings: WorkspaceSettings
  currentTaskId?: string
  tasks: Task[]
  stages: Stage[]
  executionItems: ExecutionItem[]
  progressLogs: ProgressLog[]
  maintainTouchLogs: MaintainTouchLog[]
}
