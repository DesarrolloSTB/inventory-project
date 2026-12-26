import { PencilIcon, Trash2Icon } from "lucide-react";
import { Button } from "@inventory/ui";

/** Edit and Delete of one row. `name` tells a screen reader which row it is. */
export function RowActions({ name, onEdit, onDelete }: { name: string; onEdit: () => void; onDelete: () => void }) {
  return (
    <div className="flex justify-end gap-1">
      <Button variant="ghost" size="sm" onClick={onEdit}>
        <PencilIcon data-icon="inline-start" aria-hidden="true" />
        Edit
        <span className="sr-only"> {name}</span>
      </Button>
      <Button variant="ghost" size="sm" onClick={onDelete}>
        <Trash2Icon data-icon="inline-start" aria-hidden="true" />
        Delete
        <span className="sr-only"> {name}</span>
      </Button>
    </div>
  );
}
