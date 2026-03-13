import assert from 'node:assert/strict'
import { after, before, describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'

let viteServer
let storeModule
let logicModule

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
})

after(async () => {
  await viteServer.close()
})

describe('executor store', () => {
  it('identifies weekday and weekend correctly', () => {
    assert.equal(storeModule.inferContextType('2026-03-12'), 'weekday')
    assert.equal(storeModule.inferContextType('2026-03-14'), 'weekend')
  })

  it('returns immediate action by default flag and falls back to first ordered action', () => {
    const actions = [
      { id: 'a-2', goalId: 'goal-1', title: '第二步', isDefault: false, order: 2 },
      { id: 'a-1', goalId: 'goal-1', title: '第一步', isDefault: false, order: 1 },
      { id: 'a-3', goalId: 'goal-1', title: '第三步', isDefault: true, order: 3 },
    ]

    const preferred = storeModule.getImmediateAction(actions, 'goal-1')
    assert.equal(preferred.id, 'a-3')

    const fallback = storeModule.getImmediateAction(
      actions.map((action) => ({ ...action, isDefault: false })),
      'goal-1',
    )
    assert.equal(fallback.id, 'a-1')
  })

  it('filters progress logs by the active goal before building dashboard views', () => {
    const logs = [
      { id: '1', goalId: 'goal-1', date: '2026-03-10', note: 'a', contextType: 'weekday' },
      { id: '2', goalId: 'goal-2', date: '2026-03-11', note: 'b', contextType: 'weekday' },
      { id: '3', goalId: 'goal-1', date: '2026-03-12', note: 'c', contextType: 'weekday' },
    ]

    const filtered = storeModule.getProgressLogsForGoal(logs, 'goal-1')

    assert.deepEqual(
      filtered.map((log) => log.id),
      ['1', '3'],
    )
  })

  it('counts historical progress only for the current main goal', () => {
    const logs = [
      { id: '1', goalId: 'goal-1', date: '2026-03-10', note: 'a', contextType: 'weekday' },
      { id: '2', goalId: 'goal-2', date: '2026-03-11', note: 'b', contextType: 'weekday' },
      { id: '3', goalId: 'goal-1', date: '2026-03-12', note: 'c', contextType: 'weekday' },
    ]

    assert.equal(storeModule.getGoalProgressCount(logs, 'goal-1'), 2)
    assert.equal(storeModule.getGoalProgressCount(logs, 'goal-2'), 1)
  })

  it('builds a cumulative weekday and weekend breakdown for the current main goal', () => {
    const logs = [
      { id: '1', goalId: 'goal-1', date: '2026-03-10', note: 'a', contextType: 'weekday' },
      { id: '2', goalId: 'goal-1', date: '2026-03-11', note: 'b', contextType: 'weekend' },
      { id: '3', goalId: 'goal-1', date: '2026-03-12', note: 'c', contextType: 'weekday' },
    ]

    assert.deepEqual(storeModule.getProgressBreakdown(logs), {
      totalCount: 3,
      weekdayCount: 2,
      weekendCount: 1,
    })
  })

  it('computes a healthy weekly status when weekday pushes are dominant', () => {
    const logs = [
      { id: '1', goalId: 'goal-1', date: getDateInCurrentWeek(0), note: 'a', contextType: 'weekday' },
      { id: '2', goalId: 'goal-1', date: getDateInCurrentWeek(1), note: 'b', contextType: 'weekday' },
      { id: '3', goalId: 'goal-1', date: getDateInCurrentWeek(2), note: 'c', contextType: 'weekday' },
    ]

    const stats = storeModule.getWeeklyStats(logs)
    assert.equal(stats.totalCount, 3)
    assert.equal(stats.statusText, '本周主线推进正常')
    assert.equal(stats.statusVariant, 'success')
  })

  it('computes a weekend-biased status when weekend pushes exceed weekday pushes', () => {
    const logs = [
      { id: '1', goalId: 'goal-1', date: getDateInCurrentWeek(5), note: 'a', contextType: 'weekend' },
      { id: '2', goalId: 'goal-1', date: getDateInCurrentWeek(6), note: 'b', contextType: 'weekend' },
      { id: '3', goalId: 'goal-1', date: getDateInCurrentWeek(0), note: 'c', contextType: 'weekday' },
    ]

    const stats = storeModule.getWeeklyStats(logs)
    assert.equal(stats.totalCount, 3)
    assert.equal(stats.statusText, '本周推进偏依赖周末')
    assert.equal(stats.statusVariant, 'warning')
  })

  it('computes an insufficient-touch status when weekly pushes are below threshold', () => {
    const logs = [
      { id: '1', goalId: 'goal-1', date: getDateInCurrentWeek(0), note: 'a', contextType: 'weekday' },
    ]

    const stats = storeModule.getWeeklyStats(logs)
    assert.equal(stats.totalCount, 1)
    assert.equal(stats.statusText, '本周主线触达不足')
    assert.equal(stats.statusVariant, 'destructive')
  })

  it('falls back gracefully when formatting invalid dates', () => {
    assert.equal(storeModule.formatDateLabel(''), '日期未填写')
    assert.equal(storeModule.formatDateLabel('invalid-date'), 'invalid-date')
  })

  it('migrates legacy unversioned payload into normalized state', () => {
    const legacyState = {
      goals: [
        { id: 'goal-1', name: '主线A', type: 'main', active: true },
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

    const activeMainGoals = migrated.goals.filter((goal) => goal.type === 'main' && goal.active)
    assert.equal(activeMainGoals.length, 1)
    assert.equal(migrated.goals.find((goal) => goal.id === 'goal-m').active, false)

    const goalActions = migrated.nextActions.filter((action) => action.goalId === 'goal-1')
    assert.equal(goalActions.length, 2)
    assert.equal(goalActions[0].title, '未命名动作')
    assert.equal(goalActions.filter((action) => action.isDefault).length, 1)

    assert.equal(migrated.progressLogs.length, 2)
    assert.equal(migrated.progressLogs[1].note, '未填写推进内容')
    assert.match(migrated.progressLogs[1].date, /^\d{4}-\d{2}-\d{2}$/)
  })

  it('migrates old versioned payload by using its state field', () => {
    const versionedPayload = {
      version: 1,
      state: {
        goals: [{ id: 'goal-1', name: '主线A', type: 'main', active: false }],
        nextActions: [],
        progressLogs: [],
      },
    }

    const migrated = storeModule.migrateExecutorState(versionedPayload)
    assert.ok(migrated)
    assert.equal(migrated.goals.length, 1)
    assert.equal(migrated.goals[0].active, true)
  })
})

describe('executor logic', () => {
  it('creates a progress draft from the current immediate action', () => {
    const draft = logicModule.createProgressDraft({
      id: 'action-1',
      goalId: 'goal-1',
      title: '先完成这一条',
      isDefault: true,
      order: 1,
    })

    assert.equal(draft.note, '先完成这一条')
    assert.equal(draft.completeImmediateAction, false)
    assert.ok(draft.date)
  })

  it('normalizes goal actions into a single immediate action with sequential order', () => {
    const actions = [
      { id: 'a-3', goalId: 'goal-1', title: '第三步', isDefault: false, order: 5 },
      { id: 'a-1', goalId: 'goal-1', title: '第一步', isDefault: false, order: 2 },
      { id: 'a-2', goalId: 'goal-1', title: '第二步', isDefault: true, order: 4 },
      { id: 'b-1', goalId: 'goal-2', title: '其他目标', isDefault: true, order: 1 },
    ]

    const normalized = logicModule.normalizeGoalActions(actions, 'goal-1', 'a-1')
    const goalActions = normalized.filter((action) => action.goalId === 'goal-1')

    assert.deepEqual(
      goalActions.map((action) => ({
        id: action.id,
        order: action.order,
        isDefault: action.isDefault,
      })),
      [
        { id: 'a-1', order: 1, isDefault: true },
        { id: 'a-2', order: 2, isDefault: false },
        { id: 'a-3', order: 3, isDefault: false },
      ],
    )
  })

  it('moves actions while preserving the current immediate action', () => {
    const actions = [
      { id: 'a-1', goalId: 'goal-1', title: '第一步', isDefault: true, order: 1 },
      { id: 'a-2', goalId: 'goal-1', title: '第二步', isDefault: false, order: 2 },
      { id: 'a-3', goalId: 'goal-1', title: '第三步', isDefault: false, order: 3 },
    ]

    const moved = logicModule.moveGoalAction(actions, 'goal-1', 'a-3', 'up')

    assert.deepEqual(
      moved
        .filter((action) => action.goalId === 'goal-1')
        .map((action) => ({
          id: action.id,
          order: action.order,
          isDefault: action.isDefault,
        })),
      [
        { id: 'a-1', order: 1, isDefault: true },
        { id: 'a-3', order: 2, isDefault: false },
        { id: 'a-2', order: 3, isDefault: false },
      ],
    )
  })
})
