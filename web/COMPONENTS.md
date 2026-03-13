# 组件索引

本文档用于帮助后续协作时快速判断: 当前项目里有哪些组件应该优先复用。

规则:
- 先看 `src/components/ui/`,再看 `src/features/executor/components/`
- 能通过组合和少量样式覆盖解决的,不要新建重复组件
- 新增稳定复用组件后,同步更新本文档

## 通用 UI 组件

### `src/components/ui/button.tsx`

- `Button`
- 用途: 通用按钮,支持主要操作、次要操作、图标按钮等场景
- 适用场景: 页面主按钮、列表操作按钮、弹窗关闭按钮

### `src/components/ui/badge.tsx`

- `Badge`
- 用途: 轻量标签和状态标记
- 适用场景: 主线名称、状态提示、辅助信息标签

### `src/components/ui/card.tsx`

- `Card`
- `CardHeader`
- `CardTitle`
- `CardDescription`
- `CardContent`
- `CardFooter`
- 用途: 信息卡片容器
- 适用场景: Dashboard 卡片区块、设置页分组区块、需要统一边框和留白的内容块

### `src/components/ui/dialog.tsx`

- `Dialog`
- `DialogTrigger`
- `DialogContent`
- `DialogHeader`
- `DialogTitle`
- `DialogDescription`
- `DialogClose`
- 用途: 弹窗和浮层
- 适用场景: 推进记录录入、确认操作、轻量表单弹层

## 业务复用组件

### `src/features/executor/components/form.tsx`

- `Field`
- `FieldLabel`
- `inputClassName`
- `textareaClassName`
- `CompactTextarea`
- 用途: 表单项结构和统一输入样式
- 适用场景: 设置页表单、推进记录输入、后续新增轻量录入区

### `src/features/executor/components/EmptyHint.tsx`

- `EmptyHint`
- 用途: 空状态提示,可带一个行动按钮
- 适用场景: 没有下一步动作、没有维持项、没有记录时的提示区

### `src/features/executor/components/StatBar.tsx`

- `StatBar`
- 用途: 比例条和数值展示
- 适用场景: 本周统计、累计推进拆分、后续轻量占比展示

### `src/features/executor/components/ProgressEntryDialog.tsx`

- `ProgressEntryDialog`
- 用途: 推进记录的录入与编辑弹窗
- 适用场景: 新增推进、编辑推进
- 备注: 若后续出现更多弹窗表单,优先复用其结构模式与表单样式,不要重新拼一套弹窗骨架
