import type { ComponentProps } from 'react'
import { cn } from '@/lib/cn'

export function Card({ className, ...props }: ComponentProps<'section'>) {
  return <section className={cn('bg-card rounded-card border border-line shadow-card p-card', className)} {...props} />
}

export function CardTitle({ className, ...props }: ComponentProps<'h2'>) {
  return <h2 className={cn('text-title font-bold', className)} {...props} />
}

export function CardEyebrow({ className, ...props }: ComponentProps<'p'>) {
  return <p className={cn('text-caption font-semibold uppercase tracking-wider text-fg-muted', className)} {...props} />
}
