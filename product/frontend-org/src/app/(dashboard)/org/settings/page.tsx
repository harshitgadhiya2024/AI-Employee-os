"use client";

import { useState, useEffect } from "react";
import { Header } from "@/components/layout/Header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { Building2, Save, AlertTriangle } from "lucide-react";

export default function OrgSettingsPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [saving, setSaving] = useState(false);
  const [orgName, setOrgName] = useState(user?.org_name || "");

  // Sync when auth context loads user from cookies
  useEffect(() => {
    if (user?.org_name) setOrgName(user.org_name);
  }, [user?.org_name]);

  const handleSave = async () => {
    setSaving(true);
    await new Promise((r) => setTimeout(r, 800));
    setSaving(false);
    toast({ title: "Organization updated", description: "Your organization settings have been saved." });
  };

  return (
    <div className="flex flex-col h-full">
      <Header title="Organization Settings" description="Manage your organization profile and preferences" />

      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        {/* Org Profile */}
        <Card className="border-slate-700/50 bg-slate-800/50">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <Building2 className="h-5 w-5 text-primary" /> Organization Profile
            </CardTitle>
            <CardDescription className="text-slate-400">Update your organization&apos;s public information</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-4">
              <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-primary/20 text-3xl font-bold text-primary">
                {orgName?.[0]?.toUpperCase() || "O"}
              </div>
              <Button variant="outline" className="border-slate-600 text-slate-300">Change Logo</Button>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-slate-300">Organization Name</Label>
                <Input
                  value={orgName}
                  onChange={(e) => setOrgName(e.target.value)}
                  className="border-slate-600 bg-slate-700/50 text-white"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-slate-300">Organization ID</Label>
                <div className="flex items-center gap-2">
                  <Input value={user?.org_id || "—"} disabled className="border-slate-600 bg-slate-900/50 text-slate-400 font-mono text-xs" />
                  <Badge variant="outline" className="border-slate-600 text-slate-400 shrink-0">Read-only</Badge>
                </div>
              </div>
            </div>
            <div className="space-y-2">
              <Label className="text-slate-300">Billing Email</Label>
              <Input defaultValue={user?.email || ""} className="border-slate-600 bg-slate-700/50 text-white" />
            </div>
          </CardContent>
        </Card>

        {/* Plan */}
        <Card className="border-slate-700/50 bg-slate-800/50">
          <CardHeader>
            <CardTitle className="text-white">Current Plan</CardTitle>
          </CardHeader>
          <CardContent className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2">
                <p className="text-lg font-semibold text-white">Pro Plan</p>
                <Badge className="bg-primary/20 text-primary border-primary/30">Active</Badge>
              </div>
              <p className="text-sm text-slate-400 mt-1">Unlimited agents · 10 team members · Priority support</p>
            </div>
            <Button variant="outline" className="border-slate-600 text-slate-300">Upgrade</Button>
          </CardContent>
        </Card>

        <Separator className="bg-slate-700/50" />
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-2 text-red-400">
            <AlertTriangle className="h-4 w-4" />
            <span className="text-sm">Danger zone: deleting your organization is permanent</span>
          </div>
          <Button onClick={handleSave} disabled={saving} className="gap-2">
            <Save className="h-4 w-4" />
            {saving ? "Saving..." : "Save Changes"}
          </Button>
        </div>
      </div>
    </div>
  );
}
