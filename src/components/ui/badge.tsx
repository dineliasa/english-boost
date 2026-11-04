import { cva, type VariantProps } from 'class-variance-authority'
import type { ComponentProps } from 'react'
import { cn } from '@/lib/cn'

const badgeVariants = cva('inline-flex items-center gap-1 rounded-pill px-2.5 py-0.5 text-caption font-semibold', {
  variants: {
    tone: {
      neutral: 'bg-muted text-fg',
      brand: 'bg-brand-subtle text-fg',
      accent: 'bg-accent text-fg-on-accent',
      correct: 'bg-correct-surface text-correct',
      wrong: 'bg-wrong-surface text-wrong',
      almost: 'bg-almost-surface text-almost',
    },
  },
  defaultVariants: { tone: 'neutral' },
})

export function Badge({ className, tone, ...props }: ComponentProps<'span'> & VariantProps<typeof badgeVariants>) {
  return <span className={cn(badgeVariants({ tone }), className)} {...props} />
}
