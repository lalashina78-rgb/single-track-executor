import type { LucideIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

interface EmptyStatePanelProps {
  title: string
  description?: string
  actionLabel?: string
  onAction?: () => void
  icon?: LucideIcon
  tone?: 'default' | 'inverse'
  layout?: 'split' | 'centered'
  className?: string
}

export function EmptyStatePanel({
  title,
  description,
  actionLabel,
  onAction,
  icon: Icon,
  tone = 'default',
  layout = 'split',
  className,
}: EmptyStatePanelProps) {
  const isInverse = tone === 'inverse'
  const isCentered = layout === 'centered'

  return (
    <div
      className={cn(
        'rounded-[24px] p-4',
        isInverse
          ? 'bg-transparent text-white'
          : 'border-border/70 bg-[#faf7f0] text-primary',
        className,
      )}
    >
      <div
        className={cn(
          'flex gap-4',
          isCentered
            ? 'min-h-full flex-col items-center justify-center text-center'
            : 'flex-col sm:flex-row sm:items-center sm:justify-between',
        )}
      >
        <div className={cn('space-y-2', isCentered && 'flex flex-col items-center')}>
          <div
            className={cn(
              'flex items-center gap-2',
              isInverse ? 'text-white/66' : 'text-primary/82',
              isCentered && 'flex-col gap-3',
            )}
          >
            {Icon && <Icon className={cn(isCentered ? 'h-8 w-8' : 'h-4 w-4')} />}
            <p className="text-[16px] font-medium leading-none tracking-[0.01em]">{title}</p>
          </div>
          {description && (
            <p
              className={cn(
                'max-w-xl text-sm leading-7',
                isInverse ? 'text-white/70' : 'text-muted-foreground',
              )}
            >
              {description}
            </p>
          )}
        </div>
        {!isCentered && actionLabel && onAction && (
          <Button
            className={cn(
              'self-start rounded-full sm:self-auto',
              isInverse && 'border-white/20 bg-white/10 text-white hover:bg-white/15',
            )}
            onClick={onAction}
            size="sm"
            type="button"
            variant="outline"
          >
            {actionLabel}
          </Button>
        )}
      </div>
    </div>
  )
}
