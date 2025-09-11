"use client"

import { Moon, Sun } from "lucide-react"
import { useTheme } from "./theme-context"

export function ThemeToggle() {
  const { theme, toggleTheme, isToggling } = useTheme()
  const isDark = theme === 'dark'

  return (
    <div 
      onClick={toggleTheme}
      className={`
        relative flex items-center gap-3 px-4 py-3 rounded-xl cursor-pointer
        bg-gradient-to-r from-background to-muted/30
        border border-border/40 hover:border-border/60
        shadow-sm hover:shadow-md
        transition-all duration-300 ease-out
        hover:scale-110 hover:shadow-xl hover:border-primary hover:bg-gradient-to-br hover:from-primary/10 hover:to-accent/10
        active:scale-95 active:shadow-inner
        focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2
        min-w-[160px] group
        ${isToggling ? 'pointer-events-none opacity-70 animate-pulse' : ''}
      `}
      role="button"
      tabIndex={0}
      aria-label="Toggle theme"
    >
      {/* Background gradient overlay */}
      <div className={`
        absolute inset-0 rounded-xl opacity-0 group-hover:opacity-100
        bg-gradient-to-r transition-opacity duration-300
        ${isDark 
          ? 'from-blue-500/10 to-purple-500/10' 
          : 'from-amber-500/10 to-orange-500/10'
        }
      `} />
      
      {/* Icon container */}
      <div className="relative w-6 h-6 flex items-center justify-center">
        <Sun className={`
          absolute w-5 h-5 text-amber-500 transition-all duration-500
          drop-shadow-sm
          ${isDark ? 'rotate-90 scale-0 opacity-0' : 'rotate-0 scale-100 opacity-100 drop-shadow-[0_0_8px_rgba(234,179,8,0.6)]'}
        `} />
        <Moon className={`
          absolute w-5 h-5 text-blue-400 transition-all duration-500
          drop-shadow-sm
          ${isDark ? 'rotate-0 scale-100 opacity-100 drop-shadow-[0_0_8px_rgba(96,165,250,0.6)]' : '-rotate-90 scale-0 opacity-0'}
        `} />
      </div>
      
      {/* Text */}
      <span className="text-sm font-medium text-foreground/90 group-hover:text-foreground transition-colors duration-300">
        {isDark ? 'Dark Mode' : 'Light Mode'}
      </span>
      
      {/* Enhanced loading indicator */}
      {isToggling && (
        <div className="absolute right-3 w-4 h-4">
          <div className="relative">
            <div className="w-4 h-4 border-2 border-primary/40 border-t-primary rounded-full animate-spin" />
            <div className="absolute inset-0 w-4 h-4 border-2 border-transparent border-r-accent/60 rounded-full animate-pulse" />
          </div>
        </div>
      )}
    </div>
  )
}

// Alternative compact version for mobile
export function CompactThemeToggle() {
  const { theme, toggleTheme, isToggling } = useTheme()
  const isDark = theme === 'dark'

  return (
    <div 
      onClick={toggleTheme}
      className={`
        relative w-10 h-10 rounded-full cursor-pointer
        bg-gradient-to-br from-background to-muted/50
        border border-border/30 hover:border-border/50
        shadow-sm hover:shadow-lg
        transition-all duration-300 ease-out
        hover:scale-110 hover:shadow-xl hover:border-primary hover:bg-gradient-to-br hover:from-primary/10 hover:to-accent/10
        active:scale-95 active:shadow-inner
        focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2
        flex items-center justify-center group
        ${isToggling ? 'pointer-events-none opacity-70 animate-pulse' : ''}
      `}
      title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
      role="button"
      tabIndex={0}
      aria-label="Toggle theme"
    >
      {/* Background glow effect */}
      <div className={`
        absolute inset-0 rounded-full opacity-0 group-hover:opacity-100
        transition-opacity duration-300 blur-sm
        ${isDark 
          ? 'bg-gradient-to-br from-blue-400/20 to-purple-400/20' 
          : 'bg-gradient-to-br from-amber-400/20 to-orange-400/20'
        }
      `} />
      
      {/* Icon container */}
      <div className="relative w-5 h-5 flex items-center justify-center">
        <Sun className={`
          absolute w-4 h-4 text-amber-500 transition-all duration-500
          drop-shadow-sm
          ${isDark ? 'rotate-90 scale-0 opacity-0' : 'rotate-0 scale-100 opacity-100 drop-shadow-[0_0_8px_rgba(234,179,8,0.6)]'}
        `} />
        <Moon className={`
          absolute w-4 h-4 text-blue-400 transition-all duration-500
          drop-shadow-sm
          ${isDark ? 'rotate-0 scale-100 opacity-100 drop-shadow-[0_0_8px_rgba(96,165,250,0.6)]' : '-rotate-90 scale-0 opacity-0'}
        `} />
      </div>
      
      {/* Enhanced loading overlay */}
      {isToggling && (
        <div className="absolute inset-0 rounded-full bg-gradient-to-br from-primary/20 to-accent/20 backdrop-blur-sm flex items-center justify-center">
          <div className="relative">
            <div className="w-3 h-3 border-2 border-primary/40 border-t-primary rounded-full animate-spin" />
            <div className="absolute inset-0 w-3 h-3 border-2 border-transparent border-r-accent/60 rounded-full animate-pulse" />
          </div>
        </div>
      )}
    </div>
  )
}