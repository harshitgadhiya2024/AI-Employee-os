"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { saApi } from "@/lib/superadmin-api";
import { useSAAuth } from "@/contexts/SuperAdminAuthContext";
import { saHasPermission } from "@/lib/superadmin-auth";
import { useToast } from "@/hooks/use-toast";
import { Building2, Search, MoreVertical, ChevronRight, ShieldOff, ShieldCheck, Trash2, Users, Loader2 } from "lucide-react";

interface Org {
  id: string; name: string; slug: string; plan: string;
  is_active: boolean; user_count: number; created_at: string; suspended_at?: string;
}

const PLAN_OPTIONS = ["starter", "pro", "enterprise"];

export default function OrganizationsPage() {
  const { admin } = useSAAuth();
  const { toast } = useToast();
  const [orgs, setOrgs] = useState<Org[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [planFilter, setPlanFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [confirmDelete, setConfirmDelete] = useState<Org | null>(null);
  const [confirmSuspend, setConfirmSuspend] = useState<Org | null>(null);
  const [acting, setActing] = useState(false);

  const canManage = saHasPermission(admin, "manage_orgs");

  const load = async () => {
    try {
      setOrgs(await saApi.organizations());
    } catch { toast({ title: "Failed to load organizations", variant: "destructive" }); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const filtered = orgs.filter((o) => {
    if (search && !o.name.toLowerCase().includes(search.toLowerCase()) && !o.slug.toLowerCase().includes(search.toLowerCase())) return false;
    if (planFilter !== "all" && o.plan !== planFilter) return false;
    if (statusFilter === "active" && !o.is_active) return false;
    if (statusFilter === "suspended" && o.is_active) return false;
    return true;
  });

  const handleSuspendToggle = async (org: Org) => {
    setActing(true);
    try {
      if (org.is_active) {
        await saApi.suspendOrg(org.id);
        toast({ title: `${org.name} suspended` });
      } else {
        await saApi.activateOrg(org.id);
        toast({ title: `${org.name} activated` });
      }
      load();
    } catch (e: unknown) {
      toast({ title: "Action failed", description: e instanceof Error ? e.message : "", variant: "destructive" });
    } finally { setActing(false); setConfirmSuspend(null); }
  };

  const handleDelete = async (org: Org) => {
    setActing(true);
    try {
      await saApi.deleteOrg(org.id);
      toast({ title: `${org.name} deleted permanently` });
      load();
    } catch (e: unknown) {
      toast({ title: "Delete failed", description: e instanceof Error ? e.message : "", variant: "destructive" });
    } finally { setActing(false); setConfirmDelete(null); }
  };

  const handlePlanChange = async (org: Org, plan: string) => {
    try {
      await saApi.updateOrgPlan(org.id, plan);
      toast({ title: `${org.name} plan updated to ${plan}` });
      load();
    } catch (e: unknown) {
      toast({ title: "Plan update failed", description: e instanceof Error ? e.message : "", variant: "destructive" });
    }
  };

  return (
    <div className="flex flex-col h-full">
      <header className="flex items-center justify-between border-b border-violet-500/20 bg-slate-950/50 px-6 py-4">
        <div>
          <h1 className="text-xl font-semibold text-white">Organizations</h1>
          <p className="text-sm text-slate-400 mt-0.5">Manage all customer organizations</p>
        </div>
        <Badge variant="secondary">{orgs.length} total</Badge>
      </header>

      <div className="flex-1 overflow-y-auto p-6 space-y-4">
        {/* Filters */}
        <div className="flex items-center gap-3 flex-wrap">
          <div className="relative flex-1 min-w-48">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              placeholder="Search by name or slug..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 border-slate-700 bg-slate-800/50 text-white placeholder:text-slate-500"
            />
          </div>
          <Select value={planFilter} onValueChange={setPlanFilter}>
            <SelectTrigger className="w-36 border-slate-700 bg-slate-800/50 text-white">
              <SelectValue placeholder="All Plans" />
            </SelectTrigger>
            <SelectContent className="bg-slate-800 border-slate-700 text-white">
              <SelectItem value="all">All Plans</SelectItem>
              {PLAN_OPTIONS.map((p) => <SelectItem key={p} value={p} className="capitalize">{p}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-36 border-slate-700 bg-slate-800/50 text-white">
              <SelectValue placeholder="All Status" />
            </SelectTrigger>
            <SelectContent className="bg-slate-800 border-slate-700 text-white">
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="suspended">Suspended</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Table */}
        <Card className="border-slate-700/50 bg-slate-800/50">
          <CardHeader className="pb-0">
            <CardTitle className="text-white text-base">
              <Building2 className="inline h-4 w-4 text-violet-400 mr-2" />
              {filtered.length} Organizations
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0 mt-4">
            {loading ? (
              <div className="flex items-center justify-center py-16 text-slate-400">
                <Loader2 className="h-5 w-5 animate-spin mr-2" /> Loading...
              </div>
            ) : filtered.length === 0 ? (
              <div className="py-16 text-center text-slate-400">No organizations match the filters</div>
            ) : (
              <div className="divide-y divide-slate-700/30">
                {filtered.map((org) => (
                  <div key={org.id} className="flex items-center gap-4 px-6 py-4 hover:bg-slate-700/20 transition-colors">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-500/20 text-sm font-bold text-violet-400">
                      {org.name[0].toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="font-medium text-white">{org.name}</p>
                        {!org.is_active && <Badge variant="destructive" className="text-[10px]">Suspended</Badge>}
                      </div>
                      <p className="text-xs text-slate-500">
                        @{org.slug} · <Users className="inline h-3 w-3" /> {org.user_count} users ·{" "}
                        {new Date(org.created_at).toLocaleDateString()}
                      </p>
                    </div>
                    <Select value={org.plan} onValueChange={(v) => handlePlanChange(org, v)}>
                      <SelectTrigger className="w-32 border-slate-700 bg-slate-800 text-white h-8 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="bg-slate-800 border-slate-700 text-white">
                        {PLAN_OPTIONS.map((p) => <SelectItem key={p} value={p} className="capitalize text-xs">{p}</SelectItem>)}
                      </SelectContent>
                    </Select>
                    <Badge variant={org.is_active ? "success" : "destructive"} className="text-xs w-20 justify-center">
                      {org.is_active ? "active" : "suspended"}
                    </Badge>
                    <div className="flex items-center gap-1">
                      <Link href={`/superadmin/organizations/${org.id}`}>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-400 hover:text-white">
                          <ChevronRight className="h-4 w-4" />
                        </Button>
                      </Link>
                      {canManage && (
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-400 hover:text-white">
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="bg-slate-900 border-slate-700 text-white">
                            <DropdownMenuItem asChild>
                              <Link href={`/superadmin/organizations/${org.id}`} className="cursor-pointer gap-2">
                                <ChevronRight className="h-4 w-4" /> View Details
                              </Link>
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => setConfirmSuspend(org)} className="cursor-pointer gap-2 hover:bg-slate-700">
                              {org.is_active
                                ? <><ShieldOff className="h-4 w-4 text-yellow-400" /> Suspend</>
                                : <><ShieldCheck className="h-4 w-4 text-green-400" /> Activate</>}
                            </DropdownMenuItem>
                            <DropdownMenuSeparator className="bg-slate-700" />
                            {admin?.role === "owner" && (
                              <DropdownMenuItem onClick={() => setConfirmDelete(org)} className="text-red-400 hover:bg-red-500/10 cursor-pointer gap-2">
                                <Trash2 className="h-4 w-4" /> Delete Permanently
                              </DropdownMenuItem>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Suspend/Activate confirmation */}
      <Dialog open={!!confirmSuspend} onOpenChange={() => setConfirmSuspend(null)}>
        <DialogContent className="bg-slate-900 border-slate-700 text-white">
          <DialogHeader>
            <DialogTitle>{confirmSuspend?.is_active ? "Suspend" : "Activate"} Organization</DialogTitle>
            <DialogDescription className="text-slate-400">
              {confirmSuspend?.is_active
                ? `Suspending "${confirmSuspend?.name}" will disable all users and agent access immediately.`
                : `Activating "${confirmSuspend?.name}" will restore all user access.`}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmSuspend(null)} className="border-slate-600 text-slate-300">Cancel</Button>
            <Button
              onClick={() => confirmSuspend && handleSuspendToggle(confirmSuspend)}
              disabled={acting}
              variant={confirmSuspend?.is_active ? "destructive" : "default"}
            >
              {acting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {confirmSuspend?.is_active ? "Suspend" : "Activate"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete confirmation */}
      <Dialog open={!!confirmDelete} onOpenChange={() => setConfirmDelete(null)}>
        <DialogContent className="bg-slate-900 border-slate-700 text-white">
          <DialogHeader>
            <DialogTitle className="text-red-400">Delete Organization</DialogTitle>
            <DialogDescription className="text-slate-400">
              This will permanently delete <strong className="text-white">"{confirmDelete?.name}"</strong> and all its users, tasks, and data. This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmDelete(null)} className="border-slate-600 text-slate-300">Cancel</Button>
            <Button onClick={() => confirmDelete && handleDelete(confirmDelete)} disabled={acting} variant="destructive">
              {acting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Delete Permanently
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
