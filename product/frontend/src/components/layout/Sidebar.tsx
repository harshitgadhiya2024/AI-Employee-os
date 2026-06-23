"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bot, LayoutDashboard, FolderKanban, ListTodo, Users, Settings,
  Shield, Bell, Building2, ChevronDown, LogOut, User, Plug,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/contexts/AuthContext";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const navItems = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "Projects", href: "/projects", icon: FolderKanban },
  { label: "Tasks", href: "/tasks", icon: ListTodo },
  { label: "Notifications", href: "/notifications", icon: Bell },
];

const adminItems = [
  { label: "Users", href: "/admin/users", icon: Users },
  { label: "Agents", href: "/admin/agents", icon: Bot },
  { label: "Settings", href: "/admin/settings", icon: Settings },
];

const orgItems = [
  { label: "Members", href: "/org/members", icon: Users },
  { label: "MCP Connections", href: "/org/mcp-connections", icon: Plug },
  { label: "Org Settings", href: "/org/settings", icon: Building2 },
];

function NavLink({ href, label, icon: Icon }: { href: string; label: string; icon: React.ElementType }) {
  const pathname = usePathname();
  const active = pathname === href || pathname.startsWith(href + "/");
  return (
    <Link
      href={href}
      className={cn(
        "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
        active
          ? "bg-primary text-primary-foreground"
          : "text-slate-400 hover:bg-slate-700/50 hover:text-white"
      )}
    >
      <Icon className="h-4 w-4 shrink-0" />
      {label}
    </Link>
  );
}

export function Sidebar() {
  const { user, logout } = useAuth();
  const initials = user?.name?.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2) || "?";

  return (
    <aside className="flex h-screen w-64 flex-col border-r border-slate-700/50 bg-slate-900">
      {/* Logo */}
      <div className="flex items-center gap-3 border-b border-slate-700/50 px-4 py-4">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary">
          <Bot className="h-5 w-5 text-primary-foreground" />
        </div>
        <div>
          <p className="text-sm font-semibold text-white">AI Employee OS</p>
          <p className="text-xs text-slate-400 truncate max-w-[120px]">{user?.org_name || "Organization"}</p>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
        <div className="space-y-1">
          {navItems.map((item) => <NavLink key={item.href} {...item} />)}
        </div>

        <div>
          <p className="mb-1 px-3 text-xs font-semibold uppercase tracking-wider text-slate-500">Organization</p>
          <div className="space-y-1">
            {orgItems.map((item) => <NavLink key={item.href} {...item} />)}
          </div>
        </div>

        {(user?.role === "admin" || user?.role === "owner") && (
          <div>
            <p className="mb-1 px-3 text-xs font-semibold uppercase tracking-wider text-slate-500">Admin</p>
            <div className="space-y-1">
              {adminItems.map((item) => <NavLink key={item.href} {...item} />)}
            </div>
          </div>
        )}

        <div>
          <p className="mb-1 px-3 text-xs font-semibold uppercase tracking-wider text-slate-500">Security</p>
          <NavLink href="/admin/security" label="Security" icon={Shield} />
        </div>
      </nav>

      {/* User menu */}
      <div className="border-t border-slate-700/50 p-3">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-sm hover:bg-slate-700/50 transition-colors">
              <Avatar className="h-8 w-8">
                <AvatarFallback className="bg-primary text-primary-foreground text-xs">{initials}</AvatarFallback>
              </Avatar>
              <div className="flex-1 text-left min-w-0">
                <p className="truncate font-medium text-white text-sm">{user?.name || "User"}</p>
                <p className="truncate text-xs text-slate-400">{user?.email || ""}</p>
              </div>
              <ChevronDown className="h-4 w-4 text-slate-400 shrink-0" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56 bg-slate-800 border-slate-700 text-white">
            <DropdownMenuLabel className="text-slate-400">My Account</DropdownMenuLabel>
            <DropdownMenuSeparator className="bg-slate-700" />
            <DropdownMenuItem className="hover:bg-slate-700 cursor-pointer gap-2">
              <User className="h-4 w-4" /> Profile
            </DropdownMenuItem>
            <DropdownMenuItem className="hover:bg-slate-700 cursor-pointer gap-2">
              <Settings className="h-4 w-4" /> Settings
            </DropdownMenuItem>
            <DropdownMenuSeparator className="bg-slate-700" />
            <DropdownMenuItem onClick={logout} className="hover:bg-red-500/20 text-red-400 cursor-pointer gap-2">
              <LogOut className="h-4 w-4" /> Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </aside>
  );
}
