import type { ReactNode } from "react";

/** Message for a list without rows. `children` is the next step, e.g. a button. */
export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed p-10 text-center">
      <p className="font-medium">{title}</p>
      {children}
    </div>
  );
}
