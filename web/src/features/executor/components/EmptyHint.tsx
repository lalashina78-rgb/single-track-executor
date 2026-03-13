import { Alert, AlertDescription } from '@/components/ui/alert'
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
    <Alert className="rounded-[22px] border-dashed border-border/80 bg-[#faf7f0] p-5">
      <AlertDescription className="col-start-1 leading-7 text-muted-foreground">
        {description}
      </AlertDescription>
      {actionLabel && onAction && (
        <Button
          className="mt-1 rounded-full"
          onClick={onAction}
          size="sm"
          type="button"
          variant="outline"
        >
          {actionLabel}
        </Button>
      )}
    </Alert>
  )
}
