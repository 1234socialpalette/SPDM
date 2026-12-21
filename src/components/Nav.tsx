"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const items = [
  { href: "/", label: "Command Center", icon: "◎" },
  { href: "/team", label: "Team", icon: "◉" },
  { href: "/agents", label: "AI Team", icon: "✦" },
  { href: "/approvals", label: "Approvals", icon: "✓" },
  { href: "/sales", label: "Sales", icon: "☎" },
  { href: "/clients", label: "Clients & Tasks", icon: "▤" },
  { href: "/money", label: "Money", icon: "₹" },
  { href: "/content", label: "Content", icon: "▶" },
];

export default function Nav({ pending }: { pending: number }) {
  const path = usePathname();
  return (
    <nav className="flex md:flex-col gap-1 overflow-x-auto md:overflow-visible">
      {items.map((it) => {
        const active = it.href === "/" ? path === "/" : path.startsWith(it.href);
        return (
          <Link
            key={it.href}
            href={it.href}
            className={`flex items-center gap-2 whitespace-nowrap rounded-lg px-3 py-2 text-sm ${
              active ? "bg-[var(--color-panel2)] text-white" : "text-[var(--color-muted)] hover:text-white"
            }`}
          >
            <span className="w-4 text-center opacity-80">{it.icon}</span>
            {it.label}
            {it.href === "/approvals" && pending > 0 && (
              <span className="ml-auto rounded-full bg-[var(--color-gold)] px-2 text-xs font-semibold text-black">{pending}</span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
