/**
 * ThemeToggle Component
 * next-themes 기반 테마 전환 UI
 */
'use client'

import { Sun, Moon, Monitor } from 'lucide-react'
import { useTheme } from 'next-themes'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useSiteText } from '@/lib/site-text'

export function ThemeToggle() {
  const { theme, setTheme } = useTheme()
  const { tx } = useSiteText()

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          className="relative p-2 rounded-lg bg-muted text-muted-foreground hover:bg-muted/80 transition-colors"
          aria-label={tx("테마 변경")}
        >
          <Sun className="h-5 w-5 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
          <Moon className="absolute top-2 left-2 h-5 w-5 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
          <span className="sr-only">{tx("테마 변경")}</span>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="glass-card">
        <DropdownMenuItem onClick={() => setTheme('light')} aria-label={tx("라이트 테마로 전환")}>
          <Sun className="mr-2 h-4 w-4" aria-hidden="true" />
          <span>{tx("라이트")}</span>
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => setTheme('dark')} aria-label={tx("다크 테마로 전환")}>
          <Moon className="mr-2 h-4 w-4" aria-hidden="true" />
          <span>{tx("다크")}</span>
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => setTheme('system')} aria-label={tx("시스템 테마로 전환")}>
          <Monitor className="mr-2 h-4 w-4" aria-hidden="true" />
          <span>{tx("시스템")}</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
