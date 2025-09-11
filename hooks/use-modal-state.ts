"use client"

import { useState, useCallback } from "react"

export interface UseModalStateReturn {
  isOpen: boolean
  open: () => void
  close: () => void
  toggle: () => void
}

export function useModalState(initialState = false): UseModalStateReturn {
  const [isOpen, setIsOpen] = useState(initialState)

  const open = useCallback(() => {
    setIsOpen(true)
  }, [])

  const close = useCallback(() => {
    setIsOpen(false)
  }, [])

  const toggle = useCallback(() => {
    setIsOpen(prev => !prev)
  }, [])

  return {
    isOpen,
    open,
    close,
    toggle,
  }
}

// Hook for managing multiple modal states
export function useMultiModalState<T extends string>(
  modalNames: readonly T[]
): Record<T, UseModalStateReturn> {
  const modals = {} as Record<T, UseModalStateReturn>
  
  modalNames.forEach(name => {
    modals[name] = useModalState()
  })
  
  return modals
}

// Example usage:
// const { create, edit, view } = useMultiModalState(['create', 'edit', 'view'] as const)
// create.open(), edit.close(), view.toggle()