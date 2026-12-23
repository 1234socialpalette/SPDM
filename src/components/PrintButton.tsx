"use client";

// Opens the browser's print dialog; choose "Save as PDF" to download the invoice.
export default function PrintButton({ label = "Download PDF" }: { label?: string }) {
  return (
    <button type="button" onClick={() => window.print()} className="rounded-md bg-black px-4 py-2 text-sm font-medium text-white hover:bg-neutral-800">
      {label}
    </button>
  );
}
