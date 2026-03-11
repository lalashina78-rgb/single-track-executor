import { cn } from '@/lib/utils'

interface StatBarProps {
  label: string
  value: number
  total: number
  accentClassName: string
}

export function StatBar({
  label,
  value,
  total,
  accentClassName,
}: StatBarProps) {
  const width = `${Math.min(100, Math.round((value / total) * 100))}%`

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-sm">
        <span className="text-muted-foreground">{label}</span>
        <strong className="font-medium text-primary">{value}</strong>
      </div>
      <div className="h-2.5 rounded-full bg-[#ebe4d6]">
        <div className={cn('h-2.5 rounded-full transition-all', accentClassName)} style={{ width }} />
      </div>
    </div>
  )
}
