"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { useSAAuth } from "@/contexts/SuperAdminAuthContext";
import { SA_ROLE_LABELS } from "@/lib/superadmin-auth";
import { useToast } from "@/hooks/use-toast";
import { useState } from "react";
import { Settings, Key, ShieldCheck, Globe, Save, Crown } from "lucide-react";

export default function SuperAdminSettingsPage() {
  const { admin } = useSAAuth();
  const { toast } = useToast();
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    await new Promise((r) => setTimeout(r, 800));
    setSaving(false);
    toast({ title: "Settings saved" });
  };

  return (
    <div className="flex flex-col h-full">
      <header className="flex items-center justify-between border-b border-violet-500/20 bg-slate-950/50 px-6 py-4">
        <div>
          <h1 className="text-xl font-semibold text-white">Platform Settings</h1>
          <p className="text-sm text-slate-400 mt-0.5">Global configuration for AI Employee OS</p>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        {/* Current session */}
        <Card className="border-violet-500/20 bg-violet-500/5">
          <CardContent className="flex items-center gap-4 p-5">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-violet-600">
              <Crown className="h-6 w-6 text-white" />
            </div>
            <div className="flex-1">
              <p className="font-semibold text-white">{admin?.full_name || "Platform Owner"}</p>
              <p className="text-sm text-slate-400">{admin?.email}</p>
            </div>
            <Badge variant="outline" className="border-violet-500 text-violet-400">
              {admin ? SA_ROLE_LABELS[admin.role] : ""}
            </Badge>
          </CardContent>
        </Card>

        {/* Platform config */}
        <Card className="border-slate-700/50 bg-slate-800/50">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2"><Globe className="h-5 w-5 text-violet-400" /> Platform Config</CardTitle>
            <CardDescription className="text-slate-400">Core platform settings</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-slate-300">Platform Name</Label>
                <Input defaultValue="AI Employee OS" className="border-slate-600 bg-slate-700/50 text-white" />
              </div>
              <div className="space-y-2">
                <Label className="text-slate-300">Platform URL</Label>
                <Input defaultValue="https://app.aiemployee.os" className="border-slate-600 bg-slate-700/50 text-white" />
              </div>
            </div>
            <div className="space-y-2">
              <Label className="text-slate-300">Support Email</Label>
              <Input defaultValue="support@aiemployee.os" className="border-slate-600 bg-slate-700/50 text-white" />
            </div>
          </CardContent>
        </Card>

        {/* API Keys status */}
        <Card className="border-slate-700/50 bg-slate-800/50">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2"><Key className="h-5 w-5 text-violet-400" /> API Keys Status</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {[
              { name: "KIE AI API Key",     status: true,  desc: "LLM routing (Claude, GPT-5, Gemini)" },
              { name: "JWT Secret (Org)",   status: true,  desc: "Org user authentication" },
              { name: "JWT Secret (Admin)", status: true,  desc: "SuperAdmin authentication" },
              { name: "Slack Bot Token",    status: false, desc: "Slack notifications" },
              { name: "Resend API Key",     status: false, desc: "Email notifications" },
            ].map((item) => (
              <div key={item.name} className="flex items-center justify-between rounded-lg border border-slate-700/50 p-3">
                <div>
                  <p className="text-sm font-medium text-white">{item.name}</p>
                  <p className="text-xs text-slate-500">{item.desc}</p>
                </div>
                <Badge variant={item.status ? "success" : "outline"} className={!item.status ? "border-yellow-500/50 text-yellow-400" : ""}>
                  {item.status ? "Configured" : "Not Set"}
                </Badge>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Security */}
        <Card className="border-slate-700/50 bg-slate-800/50">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2"><ShieldCheck className="h-5 w-5 text-violet-400" /> Security Settings</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-slate-300">SuperAdmin Session (hours)</Label>
                <Input defaultValue="8" type="number" className="border-slate-600 bg-slate-700/50 text-white" />
              </div>
              <div className="space-y-2">
                <Label className="text-slate-300">Org Session (hours)</Label>
                <Input defaultValue="1" type="number" className="border-slate-600 bg-slate-700/50 text-white" />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Plans config */}
        <Card className="border-slate-700/50 bg-slate-800/50">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2"><Settings className="h-5 w-5 text-violet-400" /> Plan Definitions</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="divide-y divide-slate-700/30">
              {[
                { plan: "starter",    price: "$0/mo",   agents: "3 agents",  members: "5 members" },
                { plan: "pro",        price: "$49/mo",  agents: "All agents", members: "25 members" },
                { plan: "enterprise", price: "Custom",  agents: "Unlimited",  members: "Unlimited" },
              ].map((p) => (
                <div key={p.plan} className="flex items-center gap-4 py-3">
                  <p className="capitalize font-medium text-white w-24">{p.plan}</p>
                  <p className="text-sm text-violet-400 w-20">{p.price}</p>
                  <p className="text-sm text-slate-400">{p.agents} · {p.members}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Separator className="bg-slate-700/50" />
        <div className="flex justify-end">
          <Button onClick={handleSave} disabled={saving} className="bg-violet-600 hover:bg-violet-500 gap-2 px-8">
            <Save className="h-4 w-4" />
            {saving ? "Saving..." : "Save Settings"}
          </Button>
        </div>
      </div>
    </div>
  );
}
