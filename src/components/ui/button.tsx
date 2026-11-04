import { Slot } from 'radix-ui'
import { cva, type VariantProps } from 'class-variance-authority'
import type { ComponentProps } from 'react'
import { cn } from '@/lib/cn'

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 font-semibold whitespace-nowrap select-none transition-colors duration-150 disabled:pointer-events-none disabled:opacity-45 [&_svg]:size-5 [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        primary: 'bg-primary text-fg-on-inverse hover:bg-primary-hover',
        accent: 'bg-accent text-fg-on-accent hover:bg-accent-hover',
        secondary: 'bg-secondary text-fg border border-line-strong hover:bg-secondary-hover',
        ghost: 'text-fg hover:bg-muted',
      },
      size: {
        md: 'min-h-touch px-4 text-small rounded-control',
        lg: 'min-h-14 px-6 text-body rounded-control',
        icon: 'size-touch rounded-pill',
      },
      block: { true: 'w-full' },
    },
    defaultVariants: { variant: 'primary', size: 'md' },
  },
)

export type ButtonProps = ComponentProps<'button'> & VariantProps<typeof buttonVariants> & { asChild?: boolean }

export function Button({ className, variant, size, block, asChild, type, ...props }: ButtonProps) {
  const Comp = asChild ? Slot.Root : 'button'
  return (
    <Comp
      className={cn(buttonVariants({ variant, size, block }), className)}
      {...(!asChild && { type: type ?? 'button' })}
      {...props}
    />
  )
}
