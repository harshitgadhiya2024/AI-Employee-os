"use client";

import { useEffect, useState } from "react";
import { Header } from "@/components/layout/Header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Bot, CheckCircle2, Clock, AlertCircle, TrendingUp, Activity, ListTodo, FolderKanban } from "lucide-react";

const SERVICES = [
  { name: "Auth Service", port: 8001 },
  { name: "Task Service", port: 8002 },
  { name: "Execution Service", port: 8005 },
  { name: "Notification Service", port: 8006 },
  { name: "Slack Service", port: 8007 },
  { name: "PM Agent", port: 8011 },
  { name: "Backend Agent", port: 8012 },
  { name: "Frontend Agent", port: 8013 },
  { name: "QA Agent", port: 8014 },
  { name: "Security Agent", port: 8016 },
  { name: "Reviewer Agent", port: 8017 },
  { name: "Supervisor Agent", port: 8010 },
];

type HealthStatus = "online" | "offline" | "checking";

interface ServiceHealth {
  name: string;
  port: number;
  status: HealthStatus;
  latency?: number;
}

const STATS = [
  { label: "Active Tasks", value: "24", change: "+3 today", icon: ListTodo, color: "text-blue-400" },
  { label: "Projects", value: "8", change: "2 in progress", icon: FolderKanban, color: "text-purple-400" },
  { label: "Completed", value: "147", change: "+12 this week", icon: CheckCircle2, color: "text-green-400" },
  { label: "Avg. Completion", value: "2.4h", change: "-18% faster", icon: TrendingUp, color: "text-orange-400" },
];

export default function DashboardPage() {
  const [services, setServices] = useState<ServiceHealth[]>(
    SERVICES.map((s) => ({ ...s, status: "checking" }))
  );

  useEffect(() => {
    const checkHealth = async () => {
      const updated = await Promise.all(
        SERVICES.map(async (svc) => {
          const start = Date.now();
          try {
            const res = await fetch(`http://localhost:${svc.port}/health`, { signal: AbortSignal.timeout(3000) });
            const latency = Date.now() - start;
            return { ...svc, status: res.ok ? "online" : "offline", latency } as ServiceHealth;
          } catch {
            return { ...svc, status: "offline" } as ServiceHealth;
          }
        })
      );
      setServices(updated);
    };
    checkHealth();
    const interval = setInterval(checkHealth, 30000);
    return () => clearInterval(interval);
  }, []);

  const onlineCount = services.filter((s) => s.status === "online").length;
  const healthPct = Math.round((onlineCount / services.length) * 100);

  return (
    <div className="flex flex-col h-full">
      <Header title="Dashboard" description="Overview of your AI Employee OS platform" />

      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        {/* Stats */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {STATS.map((stat) => (
            <Card key={stat.label} className="border-slate-700/50 bg-slate-800/50">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-slate-400">{stat.label}</p>
                    <p className="mt-1 text-3xl font-bold text-white">{stat.value}</p>
                    <p className="mt-1 text-xs text-slate-500">{stat.change}</p>
                  </div>
                  <div className={`rounded-xl bg-slate-700/50 p-3 ${stat.color}`}>
                    <stat.icon className="h-6 w-6" />
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* System Health */}
        <Card className="border-slate-700/50 bg-slate-800/50">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-white flex items-center gap-2">
                <Activity className="h-5 w-5 text-primary" /> System Health
              </CardTitle>
              <p className="text-sm text-slate-400 mt-1">{onlineCount}/{services.length} services online</p>
            </div>
            <div className="text-right">
              <p className="text-2xl font-bold text-white">{healthPct}%</p>
              <Progress value={healthPct} className="mt-2 w-24 h-2 bg-slate-700" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {services.map((svc) => (
                <div key={svc.port} className="flex items-center gap-3 rounded-lg border border-slate-700/50 bg-slate-900/50 px-3 py-2.5">
                  <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                    svc.status === "online" ? "bg-green-500/20" :
                    svc.status === "offline" ? "bg-red-500/20" : "bg-slate-700/50"
                  }`}>
                    {svc.status === "online" ? (
                      <CheckCircle2 className="h-4 w-4 text-green-400" />
                    ) : svc.status === "offline" ? (
                      <AlertCircle className="h-4 w-4 text-red-400" />
                    ) : (
                      <Clock className="h-4 w-4 text-slate-400 animate-pulse" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-white">{svc.name}</p>
                    <div className="flex items-center gap-2">
                      <Badge variant={svc.status === "online" ? "success" : svc.status === "offline" ? "destructive" : "secondary"} className="text-[10px] px-1.5 py-0">
                        {svc.status === "checking" ? "..." : svc.status}
                      </Badge>
                      {svc.latency && <span className="text-[10px] text-slate-500">{svc.latency}ms</span>}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Quick Actions */}
        <Card className="border-slate-700/50 bg-slate-800/50">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <Bot className="h-5 w-5 text-primary" /> AI Agents
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              {["PM Agent", "Backend", "Frontend", "QA Agent", "Security", "Reviewer"].map((agent) => (
                <div key={agent} className="flex flex-col items-center gap-2 rounded-xl border border-slate-700/50 bg-slate-900/50 p-4 text-center hover:border-primary/50 hover:bg-primary/5 transition-colors cursor-pointer">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/20">
                    <Bot className="h-5 w-5 text-primary" />
                  </div>
                  <p className="text-xs font-medium text-white">{agent}</p>
                  <Badge variant="success" className="text-[10px]">Active</Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
