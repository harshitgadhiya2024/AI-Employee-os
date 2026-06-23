"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { saApi } from "@/lib/superadmin-api";
import { useSAAuth } from "@/contexts/SuperAdminAuthContext";
import { useToast } from "@/hooks/use-toast";
import { Building2, Users, ArrowLeft, ShieldOff, ShieldCheck, Trash2, Loader2, Calendar, Crown } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

interface Org {
  id: string; name: string; slug: string; plan: string;
  is_active: boolean; user_count: number; created_at: string; suspended_at?: string;
}
interface OrgUser {
  id: string; email: string; full_name: string | null;
  role: string; is_active: boolean; created_at: string;
}

const ROLE_COLORS: Record<string, string> = {
  owner: "default", manager: "secondary", member: "outline", viewer: "outline",
};

export default function OrgDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { admin } = useSAAuth();
  const { toast } = useToast();
  const [org, setOrg] = useState<Org | null>(null);
  const [users, setUsers] = useState<OrgUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [acting, setActing] = useState(false);

  const load = async () => {
    try {
      const [o, u] = await Promise.all([saApi.getOrg(id), saApi.getOrgUsers(id)]);
      setOrg(o);
      setUsers(u);
    } catch { toast({ title: "Failed to load organization", variant: "destructive" }); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, [id]);

  const handleSuspendToggle = async () => {
    if (!org) return;
    setActing(true);
    try {
      if (org.is_active) { await saApi.suspendOrg(org.id); toast({ title: `${org.name} suspended` }); }
      else { await saApi.activateOrg(org.id); toast({ title: `${org.name} activated` }); }
      load();
    } catch (e: unknown) { toast({ title: "Failed", description: e instanceof Error ? e.message : "", variant: "destructive" }); }
    finally { setActing(false); }
  };

  const handlePlanChange = async (plan: string) => {
    if (!org) return;
    try {
      await saApi.updateOrgPlan(org.id, plan);
      toast({ title: `Plan updated to ${plan}` });
      load();
    } catch (e: unknown) { toast({ title: "Failed", description: e instanceof Error ? e.message : "", variant: "destructive" }); }
  };

  const handleDelete = async () => {
    if (!org || !confirm(`Delete "${org.name}"? This is irreversible.`)) return;
    setActing(true);
    try {
      await saApi.deleteOrg(org.id);
      toast({ title: `${org.name} deleted` });
      router.push("/superadmin/organizations");
    } catch (e: unknown) { toast({ title: "Delete failed", description: e instanceof Error ? e.message : "", variant: "destructive" }); }
    finally { setActing(false); }
  };

  if (loading) return (
    <div className="flex items-center justify-center h-full text-slate-400">
      <Loader2 className="h-6 w-6 animate-spin mr-2" /> Loading...
    </div>
  );
  if (!org) return <div className="p-6 text-red-400">Organization not found</div>;

  return (
    <div className="flex flex-col h-full">
      <header className="flex items-center gap-4 border-b border-violet-500/20 bg-slate-950/50 px-6 py-4">
        <Button variant="ghost" size="icon" onClick={() => router.back()} className="text-slate-400 hover:text-white">
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div className="flex items-center gap-3 flex-1">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-500/20 text-lg font-bold text-violet-400">
            {org.name[0].toUpperCase()}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-semibold text-white">{org.name}</h1>
              <Badge variant={org.is_active ? "success" : "destructive"} className="text-xs">
                {org.is_active ? "active" : "suspended"}
              </Badge>
            </div>
            <p className="text-sm text-slate-400">@{org.slug}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Select value={org.plan} onValueChange={handlePlanChange}>
            <SelectTrigger className="w-32 border-slate-700 bg-slate-800 text-white h-8 text-sm">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="bg-slate-800 border-slate-700 text-white">
              {["starter", "pro", "enterprise"].map((p) => (
                <SelectItem key={p} value={p} className="capitalize">{p}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            variant="outline"
            size="sm"
            onClick={handleSuspendToggle}
            disabled={acting}
            className={org.is_active
              ? "border-yellow-500/50 text-yellow-400 hover:bg-yellow-500/10"
              : "border-green-500/50 text-green-400 hover:bg-green-500/10"}
          >
            {acting ? <Loader2 className="h-4 w-4 animate-spin" /> : org.is_active
              ? <><ShieldOff className="h-4 w-4 mr-1" /> Suspend</>
              : <><ShieldCheck className="h-4 w-4 mr-1" /> Activate</>}
          </Button>
          {admin?.role === "owner" && (
            <Button variant="destructive" size="sm" onClick={handleDelete} disabled={acting}>
              <Trash2 className="h-4 w-4 mr-1" /> Delete
            </Button>
          )}
        </div>
      </header>

      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        {/* Info cards */}
        <div className="grid grid-cols-3 gap-4">
          <Card className="border-slate-700/50 bg-slate-800/50">
            <CardContent className="flex items-center gap-3 p-5">
              <Users className="h-5 w-5 text-violet-400" />
              <div>
                <p className="text-2xl font-bold text-white">{org.user_count}</p>
                <p className="text-xs text-slate-400">Team Members</p>
              </div>
            </CardContent>
          </Card>
          <Card className="border-slate-700/50 bg-slate-800/50">
            <CardContent className="flex items-center gap-3 p-5">
              <Crown className="h-5 w-5 text-yellow-400" />
              <div>
                <p className="text-lg font-bold text-white capitalize">{org.plan}</p>
                <p className="text-xs text-slate-400">Plan</p>
              </div>
            </CardContent>
          </Card>
          <Card className="border-slate-700/50 bg-slate-800/50">
            <CardContent className="flex items-center gap-3 p-5">
              <Calendar className="h-5 w-5 text-blue-400" />
              <div>
                <p className="text-sm font-bold text-white">{new Date(org.created_at).toLocaleDateString()}</p>
                <p className="text-xs text-slate-400">Member Since</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Tabs */}
        <Tabs defaultValue="users">
          <TabsList className="bg-slate-800/50 border border-slate-700/50">
            <TabsTrigger value="users" className="gap-2">
              <Users className="h-4 w-4" /> Users ({users.length})
            </TabsTrigger>
            <TabsTrigger value="details" className="gap-2">
              <Building2 className="h-4 w-4" /> Details
            </TabsTrigger>
          </TabsList>

          <TabsContent value="users" className="mt-4">
            <Card className="border-slate-700/50 bg-slate-800/50">
              <CardContent className="p-0">
                {users.length === 0 ? (
                  <p className="py-8 text-center text-slate-400">No users in this organization</p>
                ) : (
                  <div className="divide-y divide-slate-700/30">
                    {users.map((u) => {
                      const initials = u.full_name?.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2) || "?";
                      return (
                        <div key={u.id} className="flex items-center gap-4 px-6 py-4">
                          <Avatar className="h-9 w-9">
                            <AvatarFallback className="bg-slate-700 text-slate-300 text-xs">{initials}</AvatarFallback>
                          </Avatar>
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-white">{u.full_name || "—"}</p>
                            <p className="text-xs text-slate-400">{u.email}</p>
                          </div>
                          <div className="flex items-center gap-2">
                            <Badge variant={ROLE_COLORS[u.role] as "default" | "secondary" | "outline"} className="capitalize text-xs">
                              {u.role}
                            </Badge>
                            <Badge variant={u.is_active ? "success" : "destructive"} className="text-xs">
                              {u.is_active ? "active" : "inactive"}
                            </Badge>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="details" className="mt-4">
            <Card className="border-slate-700/50 bg-slate-800/50">
              <CardContent className="p-6 space-y-4">
                {[
                  ["Organization ID", org.id],
                  ["Slug", `@${org.slug}`],
                  ["Plan", org.plan],
                  ["Status", org.is_active ? "Active" : "Suspended"],
                  ["Created", new Date(org.created_at).toLocaleString()],
                  ...(org.suspended_at ? [["Suspended At", new Date(org.suspended_at).toLocaleString()]] : []),
                ].map(([label, value]) => (
                  <div key={label} className="flex items-center justify-between py-2 border-b border-slate-700/30">
                    <p className="text-sm text-slate-400">{label}</p>
                    <p className="text-sm font-medium text-white font-mono">{value}</p>
                  </div>
                ))}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
