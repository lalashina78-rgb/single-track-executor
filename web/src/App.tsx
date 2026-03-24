import { BookOpen, Leaf, PenSquare, Settings2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { MaintainTaskDetailDialog } from '@/features/executor/components/MaintainTaskDetailDialog'
import { ProgressEntryDialog } from '@/features/executor/components/ProgressEntryDialog'
import { DashboardPage } from '@/features/executor/pages/DashboardPage'
import { ProgressPage } from '@/features/executor/pages/ProgressPage'
import { SettingsPage } from '@/features/executor/pages/SettingsPage'
import { type Page, useExecutorApp } from '@/features/executor/useExecutorApp'
import { cn } from '@/lib/utils'

const navItems: Array<{
  key: Page
  label: string
  icon: typeof BookOpen
}> = [
  { key: 'dashboard', label: '学习日志', icon: BookOpen },
  { key: 'progress', label: '进展记录', icon: PenSquare },
]

const inactiveNavValue = '__inactive-nav__'

function App() {
  const {
    page,
    navigate,
    settings,
    currentTask,
    currentStage,
    nowItem,
    followUpItems,
    maintainTaskTouchStates,
    selectedMaintainTask,
    selectedMaintainTaskStage,
    selectedMaintainTaskItems,
    selectedMaintainTaskNowItem,
    progressEntryTarget,
    historyStats,
    weeklyStats,
    currentTaskProgressLogs,
    tasks,
    stages,
    executionItems,
    progressLogs,
    isThreeLevel,
    isProgressDialogOpen,
    isEditingProgress,
    progressDraft,
    openNewProgressEntry,
    openExecutionItemProgressEntry,
    openEditProgressEntry,
    cancelProgressEntry,
    openMaintainTaskDetail,
    closeMaintainTaskDetail,
    updateProgressDraft,
    handleSubmitProgress,
    handleDeleteProgress,
    updateTask,
    activateTask,
    createTask,
    deleteTask,
    toggleMaintainTaskTouch,
    createStage,
    updateStage,
    activateStage,
    deleteStage,
    reorderStage,
    addExecutionItem,
    updateExecutionItem,
    deleteExecutionItem,
    setNowExecutionItem,
    reorderExecutionItem,
    updateHierarchyMode,
    applyLabelPreset,
    updateLabel,
    handleExportBackup,
    handleImportBackup,
    handleClearData,
    handleResetSeedData,
  } = useExecutorApp()
  const navTabValue = page === 'dashboard' || page === 'progress' ? page : inactiveNavValue
  const progressDialogTask = progressEntryTarget
    ? tasks.find((task) => task.id === progressEntryTarget.taskId)
    : currentTask
  const progressDialogStage = progressEntryTarget?.stageId
    ? stages.find((stage) => stage.id === progressEntryTarget.stageId)
    : currentStage
  const progressDialogItem = progressEntryTarget?.executionItemId
    ? executionItems.find((item) => item.id === progressEntryTarget.executionItemId)
    : nowItem

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute left-[-8rem] top-[-4rem] h-64 w-64 rounded-full bg-[radial-gradient(circle,_rgba(99,122,83,0.18),_rgba(99,122,83,0))]" />
        <div className="absolute right-[-6rem] top-24 h-72 w-72 rounded-full bg-[radial-gradient(circle,_rgba(192,112,64,0.16),_rgba(192,112,64,0))]" />
        <div className="absolute bottom-[-8rem] left-1/3 h-80 w-80 rounded-full bg-[radial-gradient(circle,_rgba(138,153,109,0.12),_rgba(138,153,109,0))]" />
      </div>

      <div className="relative mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
        <header className="mb-8 overflow-hidden rounded-[32px] border border-white/70 bg-white/75 p-5 shadow-[0_20px_80px_rgba(74,64,52,0.08)] backdrop-blur">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.24em] text-primary/72">
              <Leaf className="h-4 w-4" />
              单主线学习执行器
            </div>
            <h1 className="font-display text-3xl leading-tight text-balance sm:text-5xl">
              把当前链条留在眼前，把今天的进展留在记录里。
            </h1>
          </div>
        </header>

        <div className="mb-8 flex flex-wrap items-center gap-3">
          <nav aria-label="主导航" className="flex flex-wrap items-center gap-3">
            <Tabs
              onValueChange={(value) => {
                if (value === 'dashboard' || value === 'progress') {
                  navigate(value)
                }
              }}
              value={navTabValue}
            >
              <TabsList className="h-auto gap-3 rounded-none border-0 bg-transparent p-0">
                {navItems.map((item) => {
                  const Icon = item.icon

                  return (
                    <TabsTrigger
                      key={item.key}
                      className={cn(
                        'inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/45 focus-visible:ring-offset-2 focus-visible:ring-offset-background data-[state=active]:text-primary-foreground data-[state=inactive]:text-muted-foreground',
                        'data-[state=active]:border-primary/20 data-[state=active]:bg-primary data-[state=active]:shadow-[0_10px_30px_rgba(80,93,61,0.22)]',
                        'data-[state=inactive]:border-white/80 data-[state=inactive]:bg-white/70 data-[state=inactive]:hover:border-primary/20 data-[state=inactive]:hover:text-primary',
                      )}
                      value={item.key}
                    >
                      <Icon className="h-4 w-4" />
                      {item.label}
                    </TabsTrigger>
                  )
                })}
              </TabsList>
            </Tabs>
          </nav>

          <Button
            className={cn(
              'ml-auto rounded-full border px-4 py-2 text-sm transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/45 focus-visible:ring-offset-2 focus-visible:ring-offset-background',
              page === 'settings'
                ? 'border-primary/20 bg-primary text-primary-foreground shadow-[0_10px_30px_rgba(80,93,61,0.22)]'
                : 'border-white/80 bg-white/70 text-muted-foreground hover:border-primary/20 hover:bg-white hover:text-primary',
            )}
            onClick={() => navigate('settings')}
            type="button"
            variant="ghost"
          >
            <Settings2 className="h-4 w-4" />
            设置
          </Button>
        </div>

        {page === 'dashboard' && (
          <DashboardPage
            currentStage={currentStage}
            currentTask={currentTask}
            followUpItems={followUpItems}
            historyStats={historyStats}
            isThreeLevel={isThreeLevel}
            maintainTaskTouchStates={maintainTaskTouchStates}
            nowItem={nowItem}
            onOpenMaintainTask={openMaintainTaskDetail}
            onNavigateSettings={() => navigate('settings')}
            onOpenProgress={openNewProgressEntry}
            onToggleMaintainTaskTouch={toggleMaintainTaskTouch}
            progressLogs={currentTaskProgressLogs}
            settings={settings}
            weeklyStats={weeklyStats}
          />
        )}

        {page === 'progress' && (
          <ProgressPage
            currentTask={currentTask}
            onDeleteProgress={handleDeleteProgress}
            onEditProgress={openEditProgressEntry}
            onNavigateSettings={() => navigate('settings')}
            onOpenProgress={openNewProgressEntry}
            progressLogs={currentTaskProgressLogs}
            settings={settings}
          />
        )}

        {page === 'settings' && (
          <SettingsPage
            currentTask={currentTask}
            executionItems={executionItems}
            isThreeLevel={isThreeLevel}
            onActivateStage={activateStage}
            onActivateTask={activateTask}
            onAddExecutionItem={addExecutionItem}
            onApplyLabelPreset={applyLabelPreset}
            onCreateTask={createTask}
            onCreateStage={createStage}
            onDeleteExecutionItem={deleteExecutionItem}
            onDeleteTask={deleteTask}
            onDeleteStage={deleteStage}
            onExportBackup={handleExportBackup}
            onImportBackup={handleImportBackup}
            onClearData={handleClearData}
            onReorderStage={reorderStage}
            onReorderExecutionItem={reorderExecutionItem}
            onResetSeedData={handleResetSeedData}
            onSetHierarchyMode={updateHierarchyMode}
            onSetNowExecutionItem={setNowExecutionItem}
            onUpdateExecutionItem={updateExecutionItem}
            onUpdateLabel={updateLabel}
            onUpdateTask={updateTask}
            onUpdateStage={updateStage}
            progressLogs={progressLogs}
            settings={settings}
            stages={stages}
            tasks={tasks}
          />
        )}

        <MaintainTaskDetailDialog
          items={selectedMaintainTaskItems}
          nowItem={selectedMaintainTaskNowItem}
          onClose={closeMaintainTaskDetail}
          onRecordItemProgress={openExecutionItemProgressEntry}
          open={Boolean(selectedMaintainTask)}
          settings={settings}
          stage={selectedMaintainTaskStage}
          task={selectedMaintainTask}
        />

        <ProgressEntryDialog
          allowCompleteImmediateAction={progressEntryTarget?.allowCompleteImmediateAction ?? false}
          boundItem={progressDialogItem}
          boundStage={progressDialogStage}
          boundTask={progressDialogTask}
          draft={progressDraft}
          isEditing={isEditingProgress}
          onChange={updateProgressDraft}
          onClose={cancelProgressEntry}
          onNavigateSettings={() => navigate('settings')}
          onSubmit={handleSubmitProgress}
          open={isProgressDialogOpen}
          settings={settings}
        />
      </div>
    </div>
  )
}

export default App
