"use client"

import * as React from "react"
import { AlertTriangle, Trash2 } from "lucide-react"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

interface DeleteAlertProps {
  title?: string
  description?: string
  itemName?: string
  onConfirm: () => void
  onCancel?: () => void
  isLoading?: boolean
  triggerClassName?: string
  triggerVariant?: "default" | "destructive" | "outline" | "secondary" | "ghost" | "link"
  triggerSize?: "default" | "sm" | "lg" | "icon"
  children?: React.ReactNode
  trigger?: React.ReactNode
}

export function DeleteAlert({
  title,
  description,
  itemName,
  onConfirm,
  onCancel,
  isLoading = false,
  triggerClassName,
  triggerVariant = "destructive",
  triggerSize = "sm",
  children,
  trigger,
}: DeleteAlertProps) {
  const [open, setOpen] = React.useState(false)

  const handleConfirm = () => {
    onConfirm()
    setOpen(false)
  }

  const handleCancel = () => {
    onCancel?.()
    setOpen(false)
  }

  const defaultTitle = title || `Delete ${itemName || 'Item'}`
  const defaultDescription = description || 
    `Are you sure you want to delete ${itemName || 'this item'}? This action cannot be undone.`

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger asChild>
        {trigger || children || (
          <Button
            variant={triggerVariant}
            size={triggerSize}
            className={cn(
              "hover:scale-105 transition-all duration-200 hover:shadow-lg",
              triggerClassName
            )}
            disabled={isLoading}
          >
            <Trash2 className="h-4 w-4" />
            {triggerSize !== "icon" && "Delete"}
          </Button>
        )}
      </AlertDialogTrigger>
      <AlertDialogContent className="max-w-md">
        <AlertDialogHeader className="text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-red-100 dark:bg-red-900/20">
            <AlertTriangle className="h-8 w-8 text-red-600 dark:text-red-400" />
          </div>
          <AlertDialogTitle className="text-xl font-bold text-gray-900 dark:text-gray-100">
            {defaultTitle}
          </AlertDialogTitle>
          <AlertDialogDescription className="text-gray-600 dark:text-gray-400 mt-2">
            {defaultDescription}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="gap-3 pt-6">
          <AlertDialogCancel
            onClick={handleCancel}
            className="flex-1 hover:scale-105 transition-all duration-200"
            disabled={isLoading}
          >
            Cancel
          </AlertDialogCancel>
          <AlertDialogAction
            onClick={handleConfirm}
            disabled={isLoading}
            className={cn(
              "flex-1 bg-red-600 hover:bg-red-700 dark:bg-red-600 dark:hover:bg-red-700",
              "hover:scale-105 transition-all duration-200 hover:shadow-lg",
              "focus-visible:ring-red-500/20 dark:focus-visible:ring-red-400/40"
            )}
          >
            {isLoading ? (
              <>
                <div className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                Deleting...
              </>
            ) : (
              <>
                <Trash2 className="mr-2 h-4 w-4" />
                Confirm Delete
              </>
            )}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

// Hook for simplified usage
export function useDeleteAlert() {
  const [isLoading, setIsLoading] = React.useState(false)

  const showDeleteAlert = React.useCallback(
    ({
      title,
      description,
      itemName,
      onConfirm,
    }: {
      title?: string
      description?: string
      itemName?: string
      onConfirm: () => Promise<void> | void
    }) => {
      return new Promise<boolean>((resolve) => {
        const handleConfirm = async () => {
          try {
            setIsLoading(true)
            await onConfirm()
            resolve(true)
          } catch (error) {
            console.error('Delete error:', error)
            resolve(false)
          } finally {
            setIsLoading(false)
          }
        }

        // This would need to be implemented with a context provider
        // For now, we'll just call the function directly
        handleConfirm()
      })
    },
    []
  )

  return { showDeleteAlert, isLoading }
}