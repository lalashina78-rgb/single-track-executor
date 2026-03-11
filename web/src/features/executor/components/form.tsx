import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

export const inputClassName =
  'w-full rounded-[20px] border border-border/80 bg-white/80 px-4 py-3 text-sm text-foreground outline-none transition focus:border-primary/50 focus:bg-white focus:ring-4 focus:ring-primary/10'

export const textareaClassName =
  'min-h-[124px] w-full rounded-[20px] border border-border/80 bg-white/80 px-4 py-3 text-sm text-foreground outline-none transition focus:border-primary/50 focus:bg-white focus:ring-4 focus:ring-primary/10'

export function Field({ children }: { children: ReactNode }) {
  return <div className="space-y-2">{children}</div>
}

export function FieldLabel({ children }: { children: ReactNode }) {
  return (
    <label className="block text-xs font-semibold uppercase tracking-[0.18em] text-primary/52">
      {children}
    </label>
  )
}

export function CompactTextarea({ className }: { className?: string }) {
  return cn(textareaClassName, 'min-h-[96px]', className)
}
