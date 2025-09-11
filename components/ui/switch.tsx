"use client"

import * as React from "react"
import * as SwitchPrimitive from "@radix-ui/react-switch"

import { cn } from "@/lib/utils"

function Switch({
  className,
  ...props
}: React.ComponentProps<typeof SwitchPrimitive.Root>) {
  return (
    <SwitchPrimitive.Root
      data-slot="switch"
      className={cn(
        "peer relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-all duration-300 ease-in-out outline-none focus-visible:ring-4 focus-visible:ring-primary/20 disabled:cursor-not-allowed disabled:opacity-50",
        "data-[state=checked]:bg-gradient-to-r data-[state=checked]:from-blue-500 data-[state=checked]:via-blue-600 data-[state=checked]:to-indigo-600",
        "data-[state=unchecked]:bg-gradient-to-r data-[state=unchecked]:from-gray-200 data-[state=unchecked]:via-gray-300 data-[state=unchecked]:to-gray-200",
        "dark:data-[state=unchecked]:from-gray-700 dark:data-[state=unchecked]:via-gray-600 dark:data-[state=unchecked]:to-gray-700",
        "shadow-lg data-[state=checked]:shadow-blue-500/25 data-[state=unchecked]:shadow-gray-300/25",
        "dark:data-[state=unchecked]:shadow-gray-700/25",
        "hover:scale-105 active:scale-95",
        "before:absolute before:inset-0 before:rounded-full before:bg-gradient-to-r before:from-white/20 before:to-transparent before:opacity-0 hover:before:opacity-100 before:transition-opacity before:duration-300",
        className
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb
        data-slot="switch-thumb"
        className={cn(
          "pointer-events-none block h-5 w-5 rounded-full shadow-lg ring-0 transition-all duration-300 ease-in-out",
          "bg-white dark:bg-gray-100",
          "data-[state=checked]:translate-x-5 data-[state=unchecked]:translate-x-0",
          "data-[state=checked]:shadow-blue-500/30 data-[state=unchecked]:shadow-gray-400/30",
          "dark:data-[state=unchecked]:shadow-gray-600/30",
          "relative overflow-hidden",
          "before:absolute before:inset-0 before:rounded-full before:bg-gradient-to-br before:from-white/40 before:to-transparent",
          "after:absolute after:inset-[2px] after:rounded-full after:bg-gradient-to-br after:from-transparent after:to-black/5"
        )}
      />
    </SwitchPrimitive.Root>
  )
}

export { Switch }
