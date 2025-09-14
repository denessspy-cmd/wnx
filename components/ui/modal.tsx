"use client"

import * as React from "react"
import { createPortal } from "react-dom"
import { XIcon } from "lucide-react"
import { cn } from "@/lib/utils"

interface ModalProps {
  isOpen: boolean
  onClose: () => void
  children: React.ReactNode
  className?: string
  showCloseButton?: boolean
  closeOnOverlayClick?: boolean
  closeOnEscape?: boolean
}

interface ModalContextType {
  onClose: () => void
}

const ModalContext = React.createContext<ModalContextType | null>(null)

export function Modal({
  isOpen,
  onClose,
  children,
  className,
  showCloseButton = true,
  closeOnOverlayClick = true,
  closeOnEscape = true,
}: ModalProps) {
  const [mounted, setMounted] = React.useState(false)
  const [isVisible, setIsVisible] = React.useState(false)
  const [shouldRender, setShouldRender] = React.useState(false)

  React.useEffect(() => {
    setMounted(true)
    return () => setMounted(false)
  }, [])

  React.useEffect(() => {
    if (isOpen) {
      setShouldRender(true)
      // Small delay to ensure DOM is ready before starting animation
      const timer = setTimeout(() => setIsVisible(true), 50)
      return () => clearTimeout(timer)
    } else {
      setIsVisible(false)
      // Keep rendered during exit animation
      const timer = setTimeout(() => setShouldRender(false), 300)
      return () => clearTimeout(timer)
    }
  }, [isOpen])

  React.useEffect(() => {
    if (!isOpen || typeof window === 'undefined') return

    const handleEscape = (e: KeyboardEvent) => {
      if (closeOnEscape && e.key === "Escape") {
        onClose()
      }
    }

    const handleBodyScroll = () => {
      if (typeof document !== 'undefined') {
        document.body.style.overflow = "hidden"
      }
      return () => {
        if (typeof document !== 'undefined') {
          document.body.style.overflow = "unset"
        }
      }
    }

    const cleanup = handleBodyScroll()
    if (typeof document !== 'undefined') {
      document.addEventListener("keydown", handleEscape)
    }

    return () => {
      cleanup()
      if (typeof document !== 'undefined') {
        document.removeEventListener("keydown", handleEscape)
      }
    }
  }, [isOpen, onClose, closeOnEscape])

  if (!mounted || !shouldRender) return null

  const modalContent = (
    <ModalContext.Provider value={{ onClose }}>
      <div className={cn(
        "fixed inset-0 z-50 flex items-center justify-center",
        "transition-all duration-300 ease-out",
        isVisible ? "opacity-100" : "opacity-0"
      )}>
        {/* Overlay */}
        <div
          className={cn(
            "absolute inset-0 bg-black/50 backdrop-blur-sm transition-opacity duration-300",
            isVisible ? "opacity-100" : "opacity-0"
          )}
          onClick={closeOnOverlayClick ? onClose : undefined}
        />
        
        {/* Modal Content */}
        <div
          className={cn(
            "relative bg-white dark:bg-gray-900 rounded-lg shadow-xl",
            "w-full max-w-md mx-4 p-6",
            "transform transition-all duration-300 ease-out",
            isVisible ? "scale-100 opacity-100" : "scale-95 opacity-0",
            className
          )}
          onClick={(e) => e.stopPropagation()}
        >
          {showCloseButton && (
            <button
              onClick={onClose}
              className="absolute top-4 right-4 p-1 rounded-sm opacity-70 hover:opacity-100 transition-opacity focus:outline-none focus:ring-2 focus:ring-gray-400 z-10"
              type="button"
            >
              <XIcon className="h-4 w-4" />
              <span className="sr-only">Close</span>
            </button>
          )}
          {children}
        </div>
      </div>
    </ModalContext.Provider>
  )

  return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : null
}

export function ModalHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn("flex flex-col gap-2 text-center sm:text-left mb-4", className)}
      {...props}
    />
  )
}

export function ModalTitle({ className, ...props }: React.ComponentProps<"h2">) {
  return (
    <h2
      className={cn("text-lg font-semibold leading-none tracking-tight", className)}
      {...props}
    />
  )
}

export function ModalDescription({ className, ...props }: React.ComponentProps<"p">) {
  return (
    <p
      className={cn("text-sm text-gray-600 dark:text-gray-400", className)}
      {...props}
    />
  )
}

export function ModalFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "flex flex-col-reverse gap-2 sm:flex-row sm:justify-end mt-6",
        className
      )}
      {...props}
    />
  )
}

export function ModalClose({ className, children, ...props }: React.ComponentProps<"button">) {
  const context = React.useContext(ModalContext)
  
  if (!context) {
    throw new Error("ModalClose must be used within a Modal")
  }

  return (
    <button
      onClick={context.onClose}
      className={cn("inline-flex items-center justify-center", className)}
      {...props}
    >
      {children}
    </button>
  )
}

export function useModal() {
  const context = React.useContext(ModalContext)
  if (!context) {
    throw new Error("useModal must be used within a Modal")
  }
  return context
}