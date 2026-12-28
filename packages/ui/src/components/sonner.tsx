"use client"

import type * as React from "react"
import { Toaster as Sonner, toast, type ToasterProps } from "sonner"

/**
 * Toast area (Sonner). Bottom center on mobile, bottom right on desktop.
 * Pass `theme` from the app's ui-store so toasts follow light/dark mode.
 */
function Toaster({ position = "bottom-right", ...props }: ToasterProps) {
  return (
    <Sonner
      position={position}
      className="toaster group"
      closeButton
      richColors
      style={
        {
          "--normal-bg": "var(--popover)",
          "--normal-text": "var(--popover-foreground)",
          "--normal-border": "var(--border)",
          "--border-radius": "var(--radius-lg)",
          "--warning-text": "var(--warning)", // the color of Sonner has too little contrast (AA)
        } as React.CSSProperties
      }
      {...props}
    />
  )
}

export { Toaster, toast }
