"use client";

import { useState } from "react";
import { Header } from "@/components/layout/Header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Settings, Key, Bell, Shield, Save } from "lucide-react";

export default function AdminSettingsPage() {
  const { toast } = useToast();
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    await new Promise((r) => setTimeout(r, 800));
    setSaving(false);
    toast({ title: "Settings saved", description: "Platform settings updated successfully." });
  };

  return (
    <div className="flex flex-col h-full">
      <Header title="Platform Settings" description="Configure AI Employee OS platform settings" />

      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        {/* General */}
        <Card className="border-slate-700/50 bg-slate-800/50">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2"><Settings className="h-5 w-5 text-primary" /> General</CardTitle>
            <CardDescription className="text-slate-400">Basic platform configuration</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-slate-300">Platform Name</Label>
                <Input defaultValue="AI Employee OS" className="border-slate-600 bg-slate-700/50 text-white" />
              </div>
              <div className="space-y-2">
                <Label className="text-slate-300">Support Email</Label>
                <Input defaultValue="support@aiemployee.os" className="border-slate-600 bg-slate-700/50 text-white" />
              </div>
            </div>
            <div className="space-y-2">
              <Label className="text-slate-300">Platform URL</Label>
              <Input defaultValue="https://app.aiemployee.os" className="border-slate-600 bg-slate-700/50 text-white" />
            </div>
          </CardContent>
        </Card>

        {/* API Keys */}
        <Card className="border-slate-700/50 bg-slate-800/50">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2"><Key className="h-5 w-5 text-primary" /> API Keys &amp; Integrations</CardTitle>
            <CardDescription className="text-slate-400">Manage API keys for LLM providers and integrations</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between rounded-lg border border-slate-700/50 p-4">
              <div>
                <p className="font-medium text-white">KIE AI API Key</p>
                <p className="text-sm text-slate-400">Used for all LLM routing (Claude, GPT-5, Gemini)</p>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="success">Configured</Badge>
                <Button variant="outline" size="sm" className="border-slate-600 text-slate-300">Rotate</Button>
              </div>
            </div>
            <div className="flex items-center justify-between rounded-lg border border-slate-700/50 p-4">
              <div>
                <p className="font-medium text-white">Slack Integration</p>
                <p className="text-sm text-slate-400">Bot token for notifications and approvals</p>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="border-yellow-500 text-yellow-400">Not Set</Badge>
                <Button variant="outline" size="sm" className="border-slate-600 text-slate-300">Configure</Button>
              </div>
            </div>
            <div className="flex items-center justify-between rounded-lg border border-slate-700/50 p-4">
              <div>
                <p className="font-medium text-white">Resend Email</p>
                <p className="text-sm text-slate-400">API key for transactional emails</p>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="border-yellow-500 text-yellow-400">Not Set</Badge>
                <Button variant="outline" size="sm" className="border-slate-600 text-slate-300">Configure</Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Notifications */}
        <Card className="border-slate-700/50 bg-slate-800/50">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2"><Bell className="h-5 w-5 text-primary" /> Notification Settings</CardTitle>
            <CardDescription className="text-slate-400">Configure when and how notifications are sent</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {[
              { label: "Task Completed", desc: "Notify when an AI agent completes a task" },
              { label: "Task Failed", desc: "Alert when an agent task fails or errors" },
              { label: "Human Approval Required", desc: "Notify managers when agent needs approval" },
              { label: "Agent Health Alert", desc: "Alert when an agent goes offline" },
            ].map((item) => (
              <div key={item.label} className="flex items-center justify-between py-2">
                <div>
                  <p className="text-sm font-medium text-white">{item.label}</p>
                  <p className="text-xs text-slate-400">{item.desc}</p>
                </div>
                <button className="relative h-6 w-11 rounded-full bg-primary transition-colors focus:outline-none">
                  <span className="absolute left-1 top-1 h-4 w-4 rounded-full bg-white transition-transform translate-x-5" />
                </button>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Security */}
        <Card className="border-slate-700/50 bg-slate-800/50">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2"><Shield className="h-5 w-5 text-primary" /> Security</CardTitle>
            <CardDescription className="text-slate-400">Authentication and access control settings</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-slate-300">Session Timeout (hours)</Label>
                <Input defaultValue="168" type="number" className="border-slate-600 bg-slate-700/50 text-white" />
              </div>
              <div className="space-y-2">
                <Label className="text-slate-300">Max Login Attempts</Label>
                <Input defaultValue="5" type="number" className="border-slate-600 bg-slate-700/50 text-white" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Separator className="bg-slate-700/50" />
        <div className="flex justify-end">
          <Button onClick={handleSave} disabled={saving} className="gap-2 px-8">
            <Save className="h-4 w-4" />
            {saving ? "Saving..." : "Save Settings"}
          </Button>
        </div>
      </div>
    </div>
  );
}
