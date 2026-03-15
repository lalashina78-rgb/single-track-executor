import assert from 'node:assert/strict'
import { after, before, describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'

let viteServer
let storeModule
let logicModule
let seedModule

function formatDate(date) {
  const year = date.getFullYear()
  const month = `${date.getMonth() + 1}`.padStart(2, '0')
  const day = `${date.getDate()}`.padStart(2, '0')
  return `${year}-${month}-${day}`
}

function getWeekStart(date) {
  const normalized = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  const day = normalized.getDay()
  const diff = day === 0 ? -6 : 1 - day
  normalized.setDate(normalized.getDate() + diff)
  normalized.setHours(0, 0, 0, 0)
  return normalized
}

function getDateInCurrentWeek(offset) {
  const date = getWeekStart(new Date())
  date.setDate(date.getDate() + offset)
  return formatDate(date)
}

before(async () => {
  const root = fileURLToPath(new URL('../', import.meta.url))

  viteServer = await createServer({
    appType: 'custom',
    logLevel: 'error',
    root,
    server: {
      hmr: false,
      middlewareMode: true,
    },
  })

  storeModule = await viteServer.ssrLoadModule('/src/features/executor/store.ts')
  logicModule = await viteServer.ssrLoadModule('/src/features/executor/logic.ts')
  seedModule = await viteServer.ssrLoadModule('/src/features/executor/seed.ts')
})

after(async () => {
  await viteServer.close()
})

describe('executor store', () => {
  it('identifies weekday and weekend correctly', () => {
    assert.equal(storeModule.inferContextType('2026-03-12'), 'weekday')
    assert.equal(storeModule.inferContextType('2026-03-14'), 'weekend')
  })

  it('returns the active task, current stage and current execution item from the current chain', () => {
    const state = seedModule.createSeedState()

    const currentTask = storeModule.getCurrentTask(state.tasks, state.currentTaskId)
    const currentStage = storeModule.getActiveStage(
      state.stages,
      currentTask?.id,
      currentTask?.activeStageId,
    )
    const currentItem = storeModule.getNowItem(
      state.executionItems,
      currentTask?.id,
      currentStage?.id,
    )

    assert.equal(currentTask?.name, 'Vibe Coding')
    assert.equal(currentStage?.title, '把执行器做成能连续自用一周的 MVP 闭环')
    assert.equal(currentItem?.title, '重做 Dashboard 的信息层级与视觉主次')
  })

  it('filters progress logs and historical counts by task', () => {
    const progressLogs = [
      { id: '1', taskId: 'task-1', date: '2026-03-10', note: 'a', contextType: 'weekday' },
      { id: '2', taskId: 'task-2', date: '2026-03-11', note: 'b', contextType: 'weekday' },
      { id: '3', taskId: 'task-1', date: '2026-03-12', note: 'c', contextType: 'weekday' },
    ]

    const filtered = storeModule.getProgressLogsForTask(progressLogs, 'task-1')

    assert.deepEqual(
      filtered.map((log) => log.id),
      ['1', '3'],
    )
    assert.equal(storeModule.getTaskProgressCount(progressLogs, 'task-1'), 2)
    assert.equal(storeModule.getTaskProgressCount(progressLogs, 'task-2'), 1)
  })

  it('builds a cumulative weekday and weekend breakdown', () => {
    const logs = [
      { id: '1', taskId: 'task-1', date: '2026-03-10', note: 'a', contextType: 'weekday' },
      { id: '2', taskId: 'task-1', date: '2026-03-11', note: 'b', contextType: 'weekend' },
      { id: '3', taskId: 'task-1', date: '2026-03-12', note: 'c', contextType: 'weekday' },
    ]

    assert.deepEqual(storeModule.getProgressBreakdown(logs), {
      totalCount: 3,
      weekdayCount: 2,
      weekendCount: 1,
    })
  })

  it('tracks maintain touches separately from main progress logs', () => {
    const maintainTouches = [
      { id: '1', taskId: 'task-maintain', date: getDateInCurrentWeek(0) },
      { id: '2', taskId: 'task-maintain', date: getDateInCurrentWeek(2) },
      { id: '3', taskId: 'task-maintain', date: '2026-01-01' },
    ]

    assert.equal(storeModule.hasMaintainTouchOnDate(maintainTouches, 'task-maintain', getDateInCurrentWeek(0)), true)
    assert.equal(storeModule.hasMaintainTouchOnDate(maintainTouches, 'task-maintain', getDateInCurrentWeek(1)), false)
    assert.equal(storeModule.getMaintainTouchCountInCurrentWeek(maintainTouches, 'task-maintain'), 2)
  })

  it('computes weekly status variants from the current natural week', () => {
    const healthyLogs = [
      { id: '1', taskId: 'task-1', date: getDateInCurrentWeek(0), note: 'a', contextType: 'weekday' },
      { id: '2', taskId: 'task-1', date: getDateInCurrentWeek(1), note: 'b', contextType: 'weekday' },
      { id: '3', taskId: 'task-1', date: getDateInCurrentWeek(2), note: 'c', contextType: 'weekday' },
    ]

    const weekendBiasedLogs = [
      { id: '1', taskId: 'task-1', date: getDateInCurrentWeek(5), note: 'a', contextType: 'weekend' },
      { id: '2', taskId: 'task-1', date: getDateInCurrentWeek(6), note: 'b', contextType: 'weekend' },
      { id: '3', taskId: 'task-1', date: getDateInCurrentWeek(0), note: 'c', contextType: 'weekday' },
    ]

    const insufficientLogs = [
      { id: '1', taskId: 'task-1', date: getDateInCurrentWeek(0), note: 'a', contextType: 'weekday' },
    ]

    assert.deepEqual(storeModule.getWeeklyStats(healthyLogs), {
      totalCount: 3,
      weekdayCount: 3,
      weekendCount: 0,
      statusText: '本周状态正常',
      statusVariant: 'success',
    })
    assert.deepEqual(storeModule.getWeeklyStats(weekendBiasedLogs), {
      totalCount: 3,
      weekdayCount: 1,
      weekendCount: 2,
      statusText: '本周更依赖周末',
      statusVariant: 'warning',
    })
    assert.deepEqual(storeModule.getWeeklyStats(insufficientLogs), {
      totalCount: 1,
      weekdayCount: 1,
      weekendCount: 0,
      statusText: '本周触达不足',
      statusVariant: 'destructive',
    })
  })

  it('falls back gracefully when formatting invalid dates', () => {
    assert.equal(storeModule.formatDateLabel(''), '日期未填写')
    assert.equal(storeModule.formatDateLabel('invalid-date'), 'invalid-date')
  })

  it('migrates legacy goal-based payload into normalized task-stage-item state', () => {
    const legacyState = {
      goals: [
        {
          id: 'goal-1',
          name: '主线A',
          type: 'main',
          active: true,
          currentStage: '把首页真正做完',
        },
        { id: 'goal-2', name: '主线B', type: 'main', active: true },
        { id: 'goal-m', name: '维持项', type: 'maintain', active: true },
      ],
      nextActions: [
        { id: 'a-2', goalId: 'goal-1', title: '第二步', isDefault: false, order: 2 },
        { id: 'a-1', goalId: 'goal-1', title: '', isDefault: true, order: 1 },
        { id: 'a-3', goalId: 'missing-goal', title: '孤儿动作', isDefault: false, order: 1 },
      ],
      progressLogs: [
        { id: 'l-1', goalId: 'goal-1', date: '2026-03-10', note: '推进了一步', contextType: 'weekday' },
        { id: 'l-2', goalId: 'goal-1', date: '', note: '', contextType: 'invalid' },
        { id: 'l-3', goalId: 'missing-goal', date: '2026-03-11', note: '孤儿记录', contextType: 'weekday' },
      ],
    }

    const migrated = storeModule.migrateExecutorState(legacyState)
    assert.ok(migrated)

    assert.equal(migrated.currentTaskId, 'goal-1')

    const maintainTask = migrated.tasks.find((task) => task.id === 'goal-m')
    assert.equal(maintainTask?.name, '维持项')
    assert.equal(maintainTask?.activeStageId, undefined)
    assert.deepEqual(migrated.maintainTouchLogs, [])

    const focusStage = migrated.stages.find((stage) => stage.taskId === 'goal-1')
    assert.equal(focusStage?.title, '把首页真正做完')

    const stageItems = migrated.executionItems.filter((item) => item.taskId === 'goal-1')
    assert.equal(stageItems.length, 2)
    assert.equal(stageItems[0].title, '未命名执行事项')
    assert.equal(stageItems.filter((item) => item.isNow).length, 1)

    assert.equal(migrated.progressLogs.length, 2)
    assert.equal(migrated.progressLogs[1].note, '未填写进展内容')
    assert.match(migrated.progressLogs[1].date, /^\d{4}-\d{2}-\d{2}$/)
    assert.ok(migrated.progressLogs.every((log) => log.taskId === 'goal-1'))
  })

  it('migrates versioned legacy payload through the same normalization path', () => {
    const migrated = storeModule.migrateExecutorState({
      version: 2,
      state: {
        goals: [{ id: 'goal-1', name: '主线A', type: 'main', active: false }],
        nextActions: [],
        progressLogs: [],
      },
    })

    assert.ok(migrated)
    assert.equal(migrated.tasks.length, 1)
    assert.equal(migrated.currentTaskId, 'goal-1')
    assert.equal(migrated.tasks[0].activeStageId, 'stage-goal-1-1')
    assert.equal(migrated.stages.length, 1)
    assert.deepEqual(migrated.maintainTouchLogs, [])
  })

  it('serializes and parses backup payload in current format', () => {
    const currentState = seedModule.createSeedState()
    const serialized = storeModule.serializeExecutorBackup(currentState)
    const parsed = JSON.parse(serialized)

    assert.equal(parsed.version, storeModule.EXECUTOR_STORAGE_VERSION)
    assert.ok(parsed.state)

    const restored = storeModule.parseExecutorBackup(serialized)
    assert.ok(restored)
    assert.equal(restored.tasks.length, currentState.tasks.length)
    assert.equal(restored.stages.length, currentState.stages.length)
    assert.equal(restored.executionItems.length, currentState.executionItems.length)
    assert.equal(restored.progressLogs.length, currentState.progressLogs.length)
    assert.equal(restored.maintainTouchLogs.length, currentState.maintainTouchLogs.length)
  })

  it('returns null when backup file content is invalid', () => {
    assert.equal(storeModule.parseExecutorBackup('not-json'), null)
    assert.equal(storeModule.parseExecutorBackup(JSON.stringify({ foo: 'bar' })), null)
  })
})

describe('executor logic', () => {
  it('creates a progress draft from the current execution item', () => {
    const draft = logicModule.createProgressDraft({
      id: 'item-1',
      taskId: 'task-1',
      stageId: 'stage-1',
      title: '先完成这一条',
      isNow: true,
      order: 1,
    })

    assert.equal(draft.note, '先完成这一条')
    assert.equal(draft.completeImmediateAction, false)
    assert.ok(draft.date)
  })

  it('normalizes task stages into a single active stage with sequential order', () => {
    const stages = [
      { id: 'stage-3', taskId: 'task-1', title: '第三阶段', kind: 'user', active: false, order: 5 },
      { id: 'stage-1', taskId: 'task-1', title: '第一阶段', kind: 'user', active: false, order: 2 },
      { id: 'stage-2', taskId: 'task-1', title: '第二阶段', kind: 'user', active: true, order: 4 },
      { id: 'stage-b', taskId: 'task-2', title: '别的任务', kind: 'user', active: true, order: 1 },
    ]

    const normalized = logicModule.normalizeTaskStages(stages, 'task-1', 'stage-1')
    const taskStages = normalized.filter((stage) => stage.taskId === 'task-1')

    assert.deepEqual(
      taskStages.map((stage) => ({
        id: stage.id,
        order: stage.order,
        active: stage.active,
      })),
      [
        { id: 'stage-1', order: 1, active: true },
        { id: 'stage-2', order: 2, active: false },
        { id: 'stage-3', order: 3, active: false },
      ],
    )
  })

  it('normalizes execution items into a single now item with sequential order', () => {
    const items = [
      { id: 'item-3', taskId: 'task-1', stageId: 'stage-1', title: '第三步', isNow: false, order: 5 },
      { id: 'item-1', taskId: 'task-1', stageId: 'stage-1', title: '第一步', isNow: false, order: 2 },
      { id: 'item-2', taskId: 'task-1', stageId: 'stage-1', title: '第二步', isNow: true, order: 4 },
      { id: 'item-b', taskId: 'task-2', stageId: 'stage-2', title: '别的阶段', isNow: true, order: 1 },
    ]

    const normalized = logicModule.normalizeStageExecutionItems(items, 'stage-1', 'item-1')
    const stageItems = normalized.filter((item) => item.stageId === 'stage-1')

    assert.deepEqual(
      stageItems.map((item) => ({
        id: item.id,
        order: item.order,
        isNow: item.isNow,
      })),
      [
        { id: 'item-1', order: 1, isNow: true },
        { id: 'item-2', order: 2, isNow: false },
        { id: 'item-3', order: 3, isNow: false },
      ],
    )
  })

  it('reorders execution items by drag target while keeping the current now item pinned first', () => {
    const items = [
      { id: 'item-1', taskId: 'task-1', stageId: 'stage-1', title: '现在就做', isNow: true, order: 1 },
      { id: 'item-2', taskId: 'task-1', stageId: 'stage-1', title: '第二步', isNow: false, order: 2 },
      { id: 'item-3', taskId: 'task-1', stageId: 'stage-1', title: '第三步', isNow: false, order: 3 },
    ]

    const reordered = logicModule.reorderStageExecutionItem(items, 'stage-1', 'item-3', 'item-2')
    const stageItems = reordered.filter((item) => item.stageId === 'stage-1')

    assert.deepEqual(
      stageItems.map((item) => item.id),
      ['item-1', 'item-3', 'item-2'],
    )
    assert.equal(stageItems[0].isNow, true)
  })

  it('clears execution item references from logs without touching unrelated logs', () => {
    const logs = [
      { id: 'log-1', taskId: 'task-1', executionItemId: 'item-1' },
      { id: 'log-2', taskId: 'task-1', executionItemId: 'item-2' },
      { id: 'log-3', taskId: 'task-1' },
    ]

    const cleared = logicModule.clearExecutionItemReference(logs, 'item-1')

    assert.equal(cleared[0].executionItemId, undefined)
    assert.equal(cleared[1].executionItemId, 'item-2')
    assert.equal(cleared[2].executionItemId, undefined)
  })
})
