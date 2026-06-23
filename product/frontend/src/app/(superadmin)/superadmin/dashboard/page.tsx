"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { saApi } from "@/lib/superadmin-api";
import { useSAAuth } from "@/contexts/SuperAdminAuthContext";
import { Building2, Users, ShieldCheck, Activity, TrendingUp, AlertTriangle, CheckCircle2 } from "lucide-react";

interface Stats {
  total_orgs: number;
  active_orgs: number;
  suspended_orgs: number;
  total_users: number;
  total_super_admins: number;
}

interface RecentOrg {
  id: string;
  name: string;
  plan: string;
  is_active: boolean;
  user_count: number;
  created_at: string;
}

const PLAN_COLORS: Record<string, string> = {
  starter: "secondary", pro: "default", enterprise: "success",
};

export default function SuperAdminDashboard() {
  const { admin } = useSAAuth();
  const [stats, setStats] = useState<Stats | null>(null);
  const [recentOrgs, setRecentOrgs] = useState<RecentOrg[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([saApi.stats(), saApi.organizations()])
      .then(([s, orgs]) => {
        setStats(s);
        setRecentOrgs((orgs as RecentOrg[]).slice(0, 5));
      })
      .finally(() => setLoading(false));
  }, []);

  const statCards = stats ? [
    { label: "Total Organizations", value: stats.total_orgs, icon: Building2, color: "text-violet-400", bg: "bg-violet-500/10" },
    { label: "Active Orgs", value: stats.active_orgs, icon: CheckCircle2, color: "text-green-400", bg: "bg-green-500/10" },
    { label: "Suspended Orgs", value: stats.suspended_orgs, icon: AlertTriangle, color: "text-red-400", bg: "bg-red-500/10" },
    { label: "Total Users", value: stats.total_users, icon: Users, color: "text-blue-400", bg: "bg-blue-500/10" },
    { label: "Admin Team", value: stats.total_super_admins, icon: ShieldCheck, color: "text-orange-400", bg: "bg-orange-500/10" },
    { label: "Platform Health", value: stats.total_orgs > 0 ? `${Math.round((stats.active_orgs / stats.total_orgs) * 100)}%` : "100%", icon: TrendingUp, color: "text-teal-400", bg: "bg-teal-500/10" },
  ] : [];

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <header className="flex items-center justify-between border-b border-violet-500/20 bg-slate-950/50 px-6 py-4">
        <div>
          <h1 className="text-xl font-semibold text-white">Platform Dashboard</h1>
          <p className="text-sm text-slate-400 mt-0.5">
            Welcome back, <span className="text-violet-400">{admin?.full_name || admin?.email}</span>
          </p>
        </div>
        <div className="flex items-center gap-2 rounded-lg border border-violet-500/20 bg-violet-500/10 px-3 py-1.5">
          <Activity className="h-4 w-4 text-violet-400" />
          <span className="text-xs text-violet-300 font-medium">Platform Live</span>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        {/* Stats grid */}
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
          {loading ? (
            Array.from({ length: 6 }).map((_, i) => (
              <Card key={i} className="border-slate-700/50 bg-slate-800/50 animate-pulse">
                <CardContent className="h-24 p-6" />
              </Card>
            ))
          ) : statCards.map((s) => (
            <Card key={s.label} className="border-slate-700/50 bg-slate-800/50 hover:border-violet-500/30 transition-colors">
              <CardContent className="flex items-center gap-4 p-6">
                <div className={`rounded-xl p-3 ${s.bg}`}>
                  <s.icon className={`h-6 w-6 ${s.color}`} />
                </div>
                <div>
                  <p className="text-2xl font-bold text-white">{s.value}</p>
                  <p className="text-sm text-slate-400">{s.label}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Recent organizations */}
        <Card className="border-slate-700/50 bg-slate-800/50">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-white flex items-center gap-2">
              <Building2 className="h-5 w-5 text-violet-400" /> Recent Organizations
            </CardTitle>
            <a href="/superadmin/organizations" className="text-xs text-violet-400 hover:text-violet-300 hover:underline">
              View all →
            </a>
          </CardHeader>
          <CardContent>
            {loading ? (
              <p className="text-slate-400 text-sm py-4 text-center">Loading...</p>
            ) : recentOrgs.length === 0 ? (
              <p className="text-slate-400 text-sm py-4 text-center">No organizations yet</p>
            ) : (
              <div className="divide-y divide-slate-700/50">
                {recentOrgs.map((org) => (
                  <div key={org.id} className="flex items-center gap-4 py-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-violet-500/20 text-sm font-bold text-violet-400">
                      {org.name[0].toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-white truncate">{org.name}</p>
                      <p className="text-xs text-slate-500">{org.user_count} users · {new Date(org.created_at).toLocaleDateString()}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Badge variant={PLAN_COLORS[org.plan] as "default" | "secondary" | "success"} className="capitalize text-xs">
                        {org.plan}
                      </Badge>
                      <Badge variant={org.is_active ? "success" : "destructive"} className="text-xs">
                        {org.is_active ? "active" : "suspended"}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
