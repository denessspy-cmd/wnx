"use client"

import React, { useEffect, useState, useRef } from 'react'
import { cn } from '@/lib/utils'

// Hook to detect if user prefers reduced motion (with hydration safety)
function useReducedMotion() {
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false)
  const [isMounted, setIsMounted] = useState(false)

  useEffect(() => {
    setIsMounted(true)
    
    // Only access window APIs after component is mounted
    if (typeof window === 'undefined') return
    
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    setPrefersReducedMotion(mediaQuery.matches)

    const handleChange = () => setPrefersReducedMotion(mediaQuery.matches)
    mediaQuery.addEventListener('change', handleChange)
    return () => mediaQuery.removeEventListener('change', handleChange)
  }, [])

  // Return false during SSR to prevent hydration mismatch
  return isMounted ? prefersReducedMotion : false
}

// Hook for intersection observer with optimized performance (with hydration safety)
function useIntersectionObserver({
  threshold = 0.1,
  root = null,
  rootMargin = '0px',
  freezeOnceVisible = false,
}) {
  const [entry, setEntry] = useState<IntersectionObserverEntry>()
  const [node, setNode] = useState<Element | null>(null)
  const [isMounted, setIsMounted] = useState(false)
  const observer = useRef<IntersectionObserver | null>(null)

  const frozen = entry?.isIntersecting && freezeOnceVisible

  const updateEntry = ([entry]: IntersectionObserverEntry[]): void => {
    setEntry(entry)
  }

  useEffect(() => {
    setIsMounted(true)
  }, [])

  useEffect(() => {
    // Only run on client side after component is mounted
    if (typeof window === 'undefined' || !isMounted) return
    
    const hasIOSupport = !!window.IntersectionObserver

    if (!hasIOSupport || frozen || !node) return

    const observerParams = { threshold, root, rootMargin }
    const isThresholdArray = Array.isArray(threshold)

    if (!observer.current || isThresholdArray) {
      if (observer.current) observer.current.disconnect()

      observer.current = new IntersectionObserver(updateEntry, observerParams)
    }

    observer.current.observe(node)

    return () => observer.current?.disconnect()
  }, [node, JSON.stringify(threshold), root, rootMargin, frozen, isMounted])

  const disconnect = () => observer.current?.disconnect()

  return { setNode, entry, disconnect }
}

// Optimized fade in animation component
interface FadeInProps {
  children: React.ReactNode
  className?: string
  delay?: number
  duration?: number
  threshold?: number
  once?: boolean
}

export function FadeIn({ 
  children, 
  className, 
  delay = 0, 
  duration = 300, 
  threshold = 0.1, 
  once = true 
}: FadeInProps) {
  const prefersReducedMotion = useReducedMotion()
  const { setNode, entry } = useIntersectionObserver({
    threshold,
    freezeOnceVisible: once,
  })
  const [hasAnimated, setHasAnimated] = useState(false)

  const isVisible = entry?.isIntersecting

  useEffect(() => {
    if (isVisible && !hasAnimated) {
      const timer = setTimeout(() => setHasAnimated(true), delay)
      return () => clearTimeout(timer)
    }
  }, [isVisible, hasAnimated, delay])

  if (prefersReducedMotion) {
    return <div className={className}>{children}</div>
  }

  return (
    <div
      ref={setNode}
      className={cn(
        'transition-all ease-out',
        hasAnimated ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4',
        className
      )}
      style={{
        transitionDuration: `${duration}ms`,
        transitionDelay: hasAnimated ? '0ms' : `${delay}ms`,
      }}
    >
      {children}
    </div>
  )
}

// Optimized slide up animation component
interface SlideUpProps {
  children: React.ReactNode
  className?: string
  delay?: number
  duration?: number
  distance?: number
  threshold?: number
  once?: boolean
}

export function SlideUp({ 
  children, 
  className, 
  delay = 0, 
  duration = 400, 
  distance = 20, 
  threshold = 0.1, 
  once = true 
}: SlideUpProps) {
  const prefersReducedMotion = useReducedMotion()
  const { setNode, entry } = useIntersectionObserver({
    threshold,
    freezeOnceVisible: once,
  })
  const [hasAnimated, setHasAnimated] = useState(false)

  const isVisible = entry?.isIntersecting

  useEffect(() => {
    if (isVisible && !hasAnimated) {
      const timer = setTimeout(() => setHasAnimated(true), delay)
      return () => clearTimeout(timer)
    }
  }, [isVisible, hasAnimated, delay])

  if (prefersReducedMotion) {
    return <div className={className}>{children}</div>
  }

  return (
    <div
      ref={setNode}
      className={cn(
        'transition-all ease-out',
        hasAnimated 
          ? 'opacity-100 translate-y-0' 
          : 'opacity-0',
        className
      )}
      style={{
        transform: hasAnimated 
          ? 'translate3d(0, 0, 0)' 
          : `translate3d(0, ${distance}px, 0)`,
        transitionDuration: `${duration}ms`,
        transitionDelay: hasAnimated ? '0ms' : `${delay}ms`,
      }}
    >
      {children}
    </div>
  )
}

// Optimized scale animation component
interface ScaleInProps {
  children: React.ReactNode
  className?: string
  delay?: number
  duration?: number
  scale?: number
  threshold?: number
  once?: boolean
}

export function ScaleIn({ 
  children, 
  className, 
  delay = 0, 
  duration = 300, 
  scale = 0.95, 
  threshold = 0.1, 
  once = true 
}: ScaleInProps) {
  const prefersReducedMotion = useReducedMotion()
  const { setNode, entry } = useIntersectionObserver({
    threshold,
    freezeOnceVisible: once,
  })
  const [hasAnimated, setHasAnimated] = useState(false)

  const isVisible = entry?.isIntersecting

  useEffect(() => {
    if (isVisible && !hasAnimated) {
      const timer = setTimeout(() => setHasAnimated(true), delay)
      return () => clearTimeout(timer)
    }
  }, [isVisible, hasAnimated, delay])

  if (prefersReducedMotion) {
    return <div className={className}>{children}</div>
  }

  return (
    <div
      ref={setNode}
      className={cn(
        'transition-all ease-out',
        hasAnimated 
          ? 'opacity-100' 
          : 'opacity-0',
        className
      )}
      style={{
        transform: hasAnimated 
          ? 'scale3d(1, 1, 1)' 
          : `scale3d(${scale}, ${scale}, 1)`,
        transitionDuration: `${duration}ms`,
        transitionDelay: hasAnimated ? '0ms' : `${delay}ms`,
      }}
    >
      {children}
    </div>
  )
}

// Staggered animation container
interface StaggerContainerProps {
  children: React.ReactNode
  className?: string
  staggerDelay?: number
  threshold?: number
  once?: boolean
}

export function StaggerContainer({ 
  children, 
  className, 
  staggerDelay = 100, 
  threshold = 0.1, 
  once = true 
}: StaggerContainerProps) {
  const prefersReducedMotion = useReducedMotion()
  const { setNode, entry } = useIntersectionObserver({
    threshold,
    freezeOnceVisible: once,
  })
  const [hasTriggered, setHasTriggered] = useState(false)

  const isVisible = entry?.isIntersecting

  useEffect(() => {
    if (isVisible && !hasTriggered) {
      setHasTriggered(true)
    }
  }, [isVisible, hasTriggered])

  if (prefersReducedMotion) {
    return <div className={className}>{children}</div>
  }

  return (
    <div ref={setNode} className={className}>
      {React.Children.map(children, (child, index) => {
        if (!React.isValidElement(child)) return child
        
        return React.cloneElement(child, {
          ...child.props,
          style: {
            ...child.props.style,
            animationDelay: hasTriggered ? `${index * staggerDelay}ms` : '0ms',
          },
          className: cn(
            child.props.className,
            hasTriggered ? 'animate-fade-in' : 'opacity-0'
          ),
        })
      })}
    </div>
  )
}

// Performance-optimized loading skeleton
interface OptimizedSkeletonProps {
  className?: string
  count?: number
  height?: string | number
  width?: string | number
}

export function OptimizedSkeleton({ 
  className, 
  count = 1, 
  height = '1rem', 
  width = '100%' 
}: OptimizedSkeletonProps) {
  const prefersReducedMotion = useReducedMotion()
  
  const skeletonClass = cn(
    'bg-muted rounded-md',
    !prefersReducedMotion && 'animate-pulse',
    className
  )

  const skeletonStyle = {
    height: typeof height === 'number' ? `${height}px` : height,
    width: typeof width === 'number' ? `${width}px` : width,
  }

  if (count === 1) {
    return <div className={skeletonClass} style={skeletonStyle} />
  }

  return (
    <div className="space-y-2">
      {Array.from({ length: count }).map((_, index) => (
        <div key={`skeleton-${index}-${count}`} className={skeletonClass} style={skeletonStyle} />
      ))}
    </div>
  )
}

// Optimized page transition wrapper
interface PageTransitionProps {
  children: React.ReactNode
  className?: string
}

function PageTransition({ children, className }: PageTransitionProps) {
  const prefersReducedMotion = useReducedMotion()
  const [isLoaded, setIsLoaded] = useState(false)

  useEffect(() => {
    // Use requestAnimationFrame for better performance
    const timer = requestAnimationFrame(() => {
      setIsLoaded(true)
    })
    return () => cancelAnimationFrame(timer)
  }, [])

  if (prefersReducedMotion) {
    return <div className={className}>{children}</div>
  }

  return (
    <div
      className={cn(
        'transition-all duration-300 ease-out',
        isLoaded ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2',
        className
      )}
    >
      {children}
    </div>
  )
}

export { useReducedMotion, useIntersectionObserver, PageTransition }