"use client";

import { useEffect, useState } from "react";
import { Header } from "@/components/layout/Header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { supervisorApi } from "@/lib/api-client";
import { Bot, Activity, CheckCircle2, AlertCircle, Clock, RefreshCw, Cpu, Zap } from "lucide-react";

const AGENT_META: Record<string, { model: string; port: number; description: string }> = {
  pm:        { model: "Gemini 3 Pro",    port: 8011, description: "Project planning, task breakdown, sprint estimation" },
  backend:   { model: "GPT-5",           port: 8012, description: "API development, database design, backend logic" },
  frontend:  { model: "GPT-5",           port: 8013, description: "UI components, React code, design systems" },
  qa:        { model: "GPT-5",           port: 8014, description: "Test generation, bug detection, quality assurance" },
  security:  { model: "Claude Sonnet",   port: 8016, description: "SAST scanning, secret detection, vulnerability assessment" },
  reviewer:  { model: "Claude Sonnet",   port: 8017, description: "PR reviews, inline comments, code quality" },
  supervisor: { model: "Claude Sonnet",  port: 8010, description: "Agent orchestration, multi-agent coordination" },
};

interface AgentHealth {
  name: string;
  healthy: boolean;
  url: string;
  latency_ms?: number;
  error?: string;
}

export default function AdminAgentsPage() {
  const [agents, setAgents] = useState<AgentHealth[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadAgents = async () => {
    try {
      const data = await supervisorApi.agents();
      setAgents(Array.isArray(data) ? data : []);
    } catch {
      setAgents([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => { loadAgents(); }, []);

  const handleRefresh = () => {
    setRefreshing(true);
    loadAgents();
  };

  const healthy = agents.filter((a) => a.healthy).length;
  const total = agents.length || Object.keys(AGENT_META).length;
  const healthPct = total > 0 ? Math.round((healthy / total) * 100) : 0;

  return (
    <div className="flex flex-col h-full">
      <Header title="Agent Management" description="Monitor and configure AI agent services" />

      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        {/* Summary */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Card className="border-slate-700/50 bg-slate-800/50">
            <CardContent className="flex items-center gap-4 p-6">
              <div className="rounded-lg bg-green-500/20 p-3"><CheckCircle2 className="h-5 w-5 text-green-400" /></div>
              <div>
                <p className="text-2xl font-bold text-white">{healthy}</p>
                <p className="text-sm text-slate-400">Online</p>
              </div>
            </CardContent>
          </Card>
          <Card className="border-slate-700/50 bg-slate-800/50">
            <CardContent className="flex items-center gap-4 p-6">
              <div className="rounded-lg bg-red-500/20 p-3"><AlertCircle className="h-5 w-5 text-red-400" /></div>
              <div>
                <p className="text-2xl font-bold text-white">{total - healthy}</p>
                <p className="text-sm text-slate-400">Offline</p>
              </div>
            </CardContent>
          </Card>
          <Card className="border-slate-700/50 bg-slate-800/50">
            <CardContent className="flex items-center gap-4 p-6">
              <div className="rounded-lg bg-primary/20 p-3"><Activity className="h-5 w-5 text-primary" /></div>
              <div>
                <p className="text-2xl font-bold text-white">{healthPct}%</p>
                <p className="text-sm text-slate-400">System Health</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Health bar */}
        <Card className="border-slate-700/50 bg-slate-800/50">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-3">
              <p className="text-sm font-medium text-slate-300">Overall Agent Health</p>
              <Button variant="ghost" size="sm" onClick={handleRefresh} disabled={refreshing} className="text-slate-400 hover:text-white gap-2">
                <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} /> Refresh
              </Button>
            </div>
            <Progress value={healthPct} className="h-3 bg-slate-700" />
            <p className="text-xs text-slate-500 mt-2">{healthy} of {total} agents responding</p>
          </CardContent>
        </Card>

        {/* Agent cards */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {Object.entries(AGENT_META).map(([key, meta]) => {
            const health = agents.find((a) => a.name === key || a.url?.includes(`:${meta.port}`));
            const status = loading ? "checking" : health?.healthy ? "online" : "offline";

            return (
              <Card key={key} className="border-slate-700/50 bg-slate-800/50 hover:border-slate-600 transition-colors">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                        status === "online" ? "bg-green-500/20" :
                        status === "offline" ? "bg-red-500/20" : "bg-slate-700/50"
                      }`}>
                        <Bot className={`h-5 w-5 ${
                          status === "online" ? "text-green-400" :
                          status === "offline" ? "text-red-400" : "text-slate-400"
                        }`} />
                      </div>
                      <div>
                        <CardTitle className="text-white text-base capitalize">{key} Agent</CardTitle>
                        <p className="text-xs text-slate-500">:{meta.port}</p>
                      </div>
                    </div>
                    <Badge variant={status === "online" ? "success" : status === "offline" ? "destructive" : "secondary"} className="text-xs">
                      {status === "checking" ? <Clock className="h-3 w-3 animate-pulse" /> : status}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <p className="text-sm text-slate-400">{meta.description}</p>
                  <div className="flex items-center gap-4 text-xs text-slate-500">
                    <span className="flex items-center gap-1"><Cpu className="h-3 w-3" /> {meta.model}</span>
                    {health?.latency_ms && (
                      <span className="flex items-center gap-1"><Zap className="h-3 w-3" /> {health.latency_ms}ms</span>
                    )}
                  </div>
                  {health?.error && (
                    <p className="rounded border border-red-500/20 bg-red-500/10 px-2 py-1 text-xs text-red-400 truncate">{health.error}</p>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </div>
  );
}
