"use client";

import { Bell, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/contexts/AuthContext";

interface HeaderProps {
  title: string;
  description?: string;
}

export function Header({ title, description }: HeaderProps) {
  const { user } = useAuth();

  return (
    <header className="flex items-center justify-between border-b border-slate-700/50 bg-slate-900/50 px-6 py-4 backdrop-blur">
      <div>
        <h1 className="text-xl font-semibold text-white">{title}</h1>
        {description && <p className="text-sm text-slate-400 mt-0.5">{description}</p>}
      </div>

      <div className="flex items-center gap-3">
        <div className="relative hidden md:block">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input
            placeholder="Search..."
            className="w-64 border-slate-700 bg-slate-800/50 pl-9 text-white placeholder:text-slate-500 focus:border-primary"
          />
        </div>

        <Button variant="ghost" size="icon" className="relative text-slate-400 hover:text-white hover:bg-slate-700/50">
          <Bell className="h-5 w-5" />
          <Badge className="absolute -right-1 -top-1 h-4 w-4 justify-center p-0 text-[10px]">3</Badge>
        </Button>

        <div className="flex items-center gap-2 rounded-lg border border-slate-700/50 bg-slate-800/50 px-3 py-1.5">
          <div className="h-2 w-2 rounded-full bg-green-400 animate-pulse" />
          <span className="text-xs text-slate-300">{user?.role || "viewer"}</span>
        </div>
      </div>
    </header>
  );
}
