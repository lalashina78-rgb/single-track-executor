import { Button } from '@/components/ui/button'

interface EmptyHintProps {
  description: string
  actionLabel?: string
  onAction?: () => void
}

export function EmptyHint({
  description,
  actionLabel,
  onAction,
}: EmptyHintProps) {
  return (
    <div className="rounded-[22px] border border-dashed border-border/80 bg-[#faf7f0] p-5">
      <p className="text-sm leading-7 text-muted-foreground">{description}</p>
      {actionLabel && onAction && (
        <Button
          className="mt-4 rounded-full"
          onClick={onAction}
          size="sm"
          type="button"
          variant="outline"
        >
          {actionLabel}
        </Button>
      )}
    </div>
  )
}
