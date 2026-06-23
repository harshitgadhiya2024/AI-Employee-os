"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ShieldCheck, LayoutDashboard, Building2, Users, Settings,
  LogOut, ChevronDown, Crown,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useSAAuth } from "@/contexts/SuperAdminAuthContext";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { SA_ROLE_LABELS } from "@/lib/superadmin-auth";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const navItems = [
  { label: "Dashboard",     href: "/superadmin/dashboard",     icon: LayoutDashboard },
  { label: "Organizations", href: "/superadmin/organizations", icon: Building2 },
  { label: "Admin Team",    href: "/superadmin/team",          icon: Users },
  { label: "Settings",      href: "/superadmin/settings",      icon: Settings },
];

function NavLink({ href, label, icon: Icon }: { href: string; label: string; icon: React.ElementType }) {
  const pathname = usePathname();
  const active = pathname === href || pathname.startsWith(href + "/");
  return (
    <Link
      href={href}
      className={cn(
        "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
        active
          ? "bg-violet-600 text-white shadow-lg shadow-violet-600/20"
          : "text-slate-400 hover:bg-slate-700/50 hover:text-white"
      )}
    >
      <Icon className="h-4 w-4 shrink-0" />
      {label}
    </Link>
  );
}

export function SuperAdminSidebar() {
  const { admin, logout } = useSAAuth();
  const initials = admin?.full_name?.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2) || "SA";

  return (
    <aside className="flex h-screen w-64 flex-col border-r border-violet-500/20 bg-slate-950">
      {/* Logo */}
      <div className="flex items-center gap-3 border-b border-violet-500/20 px-4 py-4">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-violet-600">
          <ShieldCheck className="h-5 w-5 text-white" />
        </div>
        <div>
          <p className="text-sm font-semibold text-white">AI Employee OS</p>
          <p className="text-xs text-violet-400 font-medium">Super Admin</p>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {navItems.map((item) => <NavLink key={item.href} {...item} />)}
      </nav>

      {/* Role badge */}
      <div className="px-4 py-2">
        <div className="flex items-center gap-2 rounded-lg bg-violet-600/10 border border-violet-500/20 px-3 py-2">
          <Crown className="h-3.5 w-3.5 text-violet-400" />
          <span className="text-xs text-violet-300 font-medium">
            {admin ? SA_ROLE_LABELS[admin.role] : "—"}
          </span>
        </div>
      </div>

      {/* User menu */}
      <div className="border-t border-violet-500/20 p-3">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="flex w-full items-center gap-3 rounded-lg px-2 py-2 hover:bg-slate-800/50 transition-colors">
              <Avatar className="h-8 w-8">
                <AvatarFallback className="bg-violet-600 text-white text-xs">{initials}</AvatarFallback>
              </Avatar>
              <div className="flex-1 text-left min-w-0">
                <p className="truncate text-sm font-medium text-white">{admin?.full_name || "Super Admin"}</p>
                <p className="truncate text-xs text-slate-400">{admin?.email || ""}</p>
              </div>
              <ChevronDown className="h-4 w-4 text-slate-400 shrink-0" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56 bg-slate-900 border-slate-700 text-white">
            <DropdownMenuLabel className="text-slate-400">
              <div>
                <p className="text-white text-sm">{admin?.full_name || "Super Admin"}</p>
                <Badge variant="outline" className="mt-1 border-violet-500 text-violet-400 text-[10px]">
                  {admin ? SA_ROLE_LABELS[admin.role] : ""}
                </Badge>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator className="bg-slate-700" />
            <DropdownMenuItem
              onClick={logout}
              className="text-red-400 hover:bg-red-500/10 cursor-pointer gap-2"
            >
              <LogOut className="h-4 w-4" /> Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </aside>
  );
}
