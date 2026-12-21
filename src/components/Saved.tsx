"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

export default function Saved() {
  const sp = useSearchParams();
  const router = useRouter();
  const path = usePathname();
  const msg = sp.get("saved");
  const [show, setShow] = useState(false);
  useEffect(() => {
    if (!msg) return;
    setShow(true);
    const t = setTimeout(() => {
      setShow(false);
      const next = new URLSearchParams(sp.toString());
      next.delete("saved");
      router.replace(`${path}${next.toString() ? "?" + next.toString() : ""}`, { scroll: false });
    }, 2500);
    return () => clearTimeout(t);
  }, [msg, path, router, sp]);
  if (!show || !msg) return null;
  return (
    <div className="fixed bottom-5 right-5 z-50 rounded-lg bg-emerald-500 px-4 py-2 text-sm font-medium text-black shadow-lg">
      ✓ {msg}
    </div>
  );
}
