"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import clsx from "clsx";

const NAV = [
  { href: "/dashboard",          label: "Dashboard",  icon: "⬛" },
  { href: "/dashboard/tasks",    label: "Tasks",       icon: "📋" },
  { href: "/dashboard/agents",   label: "Agents",      icon: "🤖" },
  { href: "/dashboard/projects", label: "Projects",    icon: "📁" },
  { href: "/dashboard/logs",     label: "Live Logs",   icon: "📡" },
  { href: "/dashboard/employee", label: "My Work",     icon: "👤" },
];

export function Sidebar() {
  const path = usePathname();
  return (
    <aside className="w-60 shrink-0 bg-slate-900 text-white flex flex-col min-h-screen">
      <div className="px-6 py-5 border-b border-slate-700">
        <h1 className="text-lg font-bold tracking-tight">AI Employee OS</h1>
        <p className="text-xs text-slate-400 mt-0.5">Multi-Agent Platform</p>
      </div>
      <nav className="flex-1 px-3 py-4 space-y-1">
        {NAV.map(({ href, label, icon }) => (
          <Link
            key={href}
            href={href}
            className={clsx(
              "flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors",
              path === href
                ? "bg-brand text-white"
                : "text-slate-300 hover:bg-slate-800 hover:text-white"
            )}
          >
            <span className="text-base">{icon}</span>
            {label}
          </Link>
        ))}
      </nav>
      <div className="px-6 py-4 border-t border-slate-700 text-xs text-slate-500">
        v1.0.0 — 20 services
      </div>
    </aside>
  );
}
