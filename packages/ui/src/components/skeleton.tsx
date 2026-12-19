import * as React from "react"
import { cn } from "cn"

/** Decorative placeholder. Wrap groups of skeletons in an element with role="status" and a "Loading..." label. */
function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="skeleton"
      aria-hidden="true"
      className={cn("animate-pulse rounded-md bg-muted", className)}
      {...props}
    />
  )
}

export { Skeleton }
