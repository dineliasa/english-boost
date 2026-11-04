import { clsx, type ClassValue } from 'clsx'
import { extendTailwindMerge } from 'tailwind-merge'

/**
 * tailwind-merge muss unsere eigenen Schriftgrößen kennen, sonst hält es
 * "text-small" für eine Textfarbe und löscht z. B. "text-fg-on-inverse".
 */
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      text: ['caption', 'small', 'body', 'title', 'heading', 'display', 'lesson', 'nav'],
    },
  },
})

export const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs))
