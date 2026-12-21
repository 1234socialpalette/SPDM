"use client";

import { useState } from "react";
import { deleteRow } from "@/app/actions";

// Two-step delete with no browser popup: first click asks, second click deletes.
export default function DeleteButton({ table, id, label = "Delete" }: { table: string; id: number; label?: string }) {
  const [ask, setAsk] = useState(false);
  if (!ask)
    return (
      <button type="button" onClick={() => setAsk(true)} className="text-xs text-[var(--color-muted)] hover:text-red-300" aria-label={`${label} this row`}>
        {label}
      </button>
    );
  return (
    <span className="inline-flex items-center gap-1 text-xs">
      <span className="text-red-300">Sure?</span>
      <button type="submit" formAction={deleteRow} formNoValidate name="__del" value="1" className="rounded bg-red-500/20 px-2 py-0.5 text-red-300 hover:bg-red-500/30">Yes, delete</button>
      <button type="button" onClick={() => setAsk(false)} className="px-1 text-[var(--color-muted)] hover:text-white">No</button>
      <input type="hidden" name="table" value={table} />
      <input type="hidden" name="id" value={id} />
    </span>
  );
}
