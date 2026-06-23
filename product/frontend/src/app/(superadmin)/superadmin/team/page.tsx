"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { saApi } from "@/lib/superadmin-api";
import { useSAAuth } from "@/contexts/SuperAdminAuthContext";
import { SA_ROLE_LABELS, type SuperAdminUser } from "@/lib/superadmin-auth";
import { useToast } from "@/hooks/use-toast";
import { ShieldCheck, UserPlus, MoreVertical, Trash2, Loader2, Crown, Headphones, CreditCard, Eye } from "lucide-react";

type SARole = SuperAdminUser["role"];

const ROLE_INFO: Record<SARole, { icon: React.ElementType; color: string; desc: string }> = {
  owner:    { icon: Crown,       color: "text-yellow-400",  desc: "Full platform access. Can do everything." },
  support:  { icon: Headphones,  color: "text-blue-400",    desc: "View & manage orgs, view users." },
  billing:  { icon: CreditCard,  color: "text-green-400",   desc: "Manage plans and billing." },
  readonly: { icon: Eye,         color: "text-slate-400",   desc: "View-only access." },
};

interface TeamMember {
  id: string; email: string; full_name: string | null;
  role: SARole; is_active: boolean; created_at: string;
}

export default function SuperAdminTeamPage() {
  const { admin: currentAdmin } = useSAAuth();
  const { toast } = useToast();
  const [team, setTeam] = useState<TeamMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [addOpen, setAddOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({ email: "", password: "", full_name: "", role: "support" as SARole });

  const isOwner = currentAdmin?.role === "owner";

  const load = async () => {
    try { setTeam(await saApi.team()); }
    catch { toast({ title: "Failed to load team", variant: "destructive" }); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const handleAdd = async () => {
    if (!form.email || !form.password) return;
    setSubmitting(true);
    try {
      await saApi.createTeamMember({ ...form, full_name: form.full_name || undefined });
      toast({ title: "Team member added", description: `${form.email} added as ${form.role}` });
      setAddOpen(false);
      setForm({ email: "", password: "", full_name: "", role: "support" });
      load();
    } catch (e: unknown) {
      toast({ title: "Failed", description: e instanceof Error ? e.message : "", variant: "destructive" });
    } finally { setSubmitting(false); }
  };

  const handleToggleActive = async (member: TeamMember) => {
    try {
      await saApi.updateTeamMember(member.id, { is_active: !member.is_active });
      toast({ title: `${member.email} ${member.is_active ? "deactivated" : "activated"}` });
      load();
    } catch (e: unknown) {
      toast({ title: "Failed", description: e instanceof Error ? e.message : "", variant: "destructive" });
    }
  };

  const handleDelete = async (member: TeamMember) => {
    if (!confirm(`Remove ${member.email} from the admin team?`)) return;
    try {
      await saApi.deleteTeamMember(member.id);
      toast({ title: `${member.email} removed` });
      load();
    } catch (e: unknown) {
      toast({ title: "Failed", description: e instanceof Error ? e.message : "", variant: "destructive" });
    }
  };

  const handleRoleChange = async (member: TeamMember, role: string) => {
    try {
      await saApi.updateTeamMember(member.id, { role });
      toast({ title: `Role updated to ${role}` });
      load();
    } catch (e: unknown) {
      toast({ title: "Failed", description: e instanceof Error ? e.message : "", variant: "destructive" });
    }
  };

  return (
    <div className="flex flex-col h-full">
      <header className="flex items-center justify-between border-b border-violet-500/20 bg-slate-950/50 px-6 py-4">
        <div>
          <h1 className="text-xl font-semibold text-white">Admin Team</h1>
          <p className="text-sm text-slate-400 mt-0.5">Manage who has access to the Super Admin panel</p>
        </div>
        {isOwner && (
          <Button onClick={() => setAddOpen(true)} className="bg-violet-600 hover:bg-violet-500 gap-2">
            <UserPlus className="h-4 w-4" /> Add Member
          </Button>
        )}
      </header>

      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        {/* Role cards */}
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {(Object.entries(ROLE_INFO) as [SARole, typeof ROLE_INFO[SARole]][]).map(([role, info]) => {
            const count = team.filter((m) => m.role === role).length;
            return (
              <Card key={role} className="border-slate-700/50 bg-slate-800/50">
                <CardContent className="p-4 space-y-2">
                  <div className="flex items-center gap-2">
                    <info.icon className={`h-4 w-4 ${info.color}`} />
                    <p className="text-sm font-medium text-white">{SA_ROLE_LABELS[role]}</p>
                    <Badge variant="secondary" className="ml-auto text-xs">{count}</Badge>
                  </div>
                  <p className="text-xs text-slate-500">{info.desc}</p>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Team list */}
        <Card className="border-slate-700/50 bg-slate-800/50">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-violet-400" /> Super Admin Members ({team.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {loading ? (
              <div className="flex items-center justify-center py-12 text-slate-400">
                <Loader2 className="h-5 w-5 animate-spin mr-2" /> Loading...
              </div>
            ) : (
              <div className="divide-y divide-slate-700/30">
                {team.map((member) => {
                  const initials = member.full_name?.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2) || member.email[0].toUpperCase();
                  const isCurrentUser = member.id === currentAdmin?.id;
                  const RoleIcon = ROLE_INFO[member.role]?.icon || Eye;
                  return (
                    <div key={member.id} className="flex items-center gap-4 px-6 py-4">
                      <Avatar className="h-10 w-10">
                        <AvatarFallback className="bg-violet-600/30 text-violet-300 text-sm">{initials}</AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="font-medium text-white">{member.full_name || "—"}</p>
                          {isCurrentUser && <Badge variant="outline" className="border-violet-500 text-violet-400 text-[10px]">You</Badge>}
                          {!member.is_active && <Badge variant="destructive" className="text-[10px]">Inactive</Badge>}
                        </div>
                        <p className="text-xs text-slate-400">{member.email}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <RoleIcon className={`h-4 w-4 ${ROLE_INFO[member.role]?.color}`} />
                        {isOwner && !isCurrentUser && member.role !== "owner" ? (
                          <Select value={member.role} onValueChange={(v) => handleRoleChange(member, v)}>
                            <SelectTrigger className="w-28 border-slate-700 bg-slate-800 text-white h-7 text-xs">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent className="bg-slate-900 border-slate-700 text-white">
                              <SelectItem value="support">Support</SelectItem>
                              <SelectItem value="billing">Billing</SelectItem>
                              <SelectItem value="readonly">Read-Only</SelectItem>
                            </SelectContent>
                          </Select>
                        ) : (
                          <Badge variant="outline" className="border-slate-700 text-slate-300 capitalize text-xs">
                            {SA_ROLE_LABELS[member.role]}
                          </Badge>
                        )}
                      </div>
                      {isOwner && !isCurrentUser && member.role !== "owner" && (
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-400 hover:text-white">
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="bg-slate-900 border-slate-700 text-white">
                            <DropdownMenuItem onClick={() => handleToggleActive(member)} className="cursor-pointer hover:bg-slate-800 gap-2">
                              {member.is_active ? "Deactivate" : "Activate"}
                            </DropdownMenuItem>
                            <DropdownMenuSeparator className="bg-slate-700" />
                            <DropdownMenuItem onClick={() => handleDelete(member)} className="text-red-400 hover:bg-red-500/10 cursor-pointer gap-2">
                              <Trash2 className="h-4 w-4" /> Remove
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Add dialog */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="bg-slate-900 border-slate-700 text-white max-w-md">
          <DialogHeader>
            <DialogTitle>Add Admin Team Member</DialogTitle>
            <DialogDescription className="text-slate-400">
              Grant someone access to the Super Admin panel with a specific role.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label className="text-slate-300">Full Name</Label>
              <Input
                placeholder="Jane Doe"
                value={form.full_name}
                onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                className="border-slate-700 bg-slate-800/50 text-white placeholder:text-slate-500"
              />
            </div>
            <div className="space-y-2">
              <Label className="text-slate-300">Email *</Label>
              <Input
                type="email"
                placeholder="admin@company.com"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="border-slate-700 bg-slate-800/50 text-white placeholder:text-slate-500"
              />
            </div>
            <div className="space-y-2">
              <Label className="text-slate-300">Password *</Label>
              <Input
                type="password"
                placeholder="Min 8 characters"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className="border-slate-700 bg-slate-800/50 text-white placeholder:text-slate-500"
              />
            </div>
            <div className="space-y-2">
              <Label className="text-slate-300">Role</Label>
              <Select value={form.role} onValueChange={(v) => setForm({ ...form, role: v as SARole })}>
                <SelectTrigger className="border-slate-700 bg-slate-800/50 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-slate-900 border-slate-700 text-white">
                  <SelectItem value="support">Support — View & manage orgs</SelectItem>
                  <SelectItem value="billing">Billing — Manage plans</SelectItem>
                  <SelectItem value="readonly">Read-Only — View only</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddOpen(false)} className="border-slate-600 text-slate-300">Cancel</Button>
            <Button
              onClick={handleAdd}
              disabled={submitting || !form.email || !form.password}
              className="bg-violet-600 hover:bg-violet-500"
            >
              {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Add Member
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
