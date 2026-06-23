"use client";

import { useEffect, useState } from "react";
import { Header } from "@/components/layout/Header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { authApi } from "@/lib/api-client";
import { useToast } from "@/hooks/use-toast";
import { UserPlus, Search, MoreVertical, Shield, Eye, UserCheck, Trash2 } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

const ROLES = ["admin", "manager", "viewer"] as const;
type Role = typeof ROLES[number];

const roleBadgeVariant: Record<Role, "default" | "secondary" | "outline"> = {
  admin: "default", manager: "secondary", viewer: "outline",
};

const roleIcons: Record<Role, React.ElementType> = {
  admin: Shield, manager: UserCheck, viewer: Eye,
};

interface User { id: string; email: string; name: string; role: Role; created_at?: string; }

export default function AdminUsersPage() {
  const { toast } = useToast();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<Role>("viewer");
  const [inviting, setInviting] = useState(false);

  const loadUsers = async () => {
    try {
      const data = await authApi.users();
      setUsers(data);
    } catch {
      toast({ title: "Failed to load users", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadUsers(); }, []);

  const handleRoleChange = async (userId: string, role: Role) => {
    try {
      await authApi.updateUserRole(userId, role);
      setUsers((prev) => prev.map((u) => u.id === userId ? { ...u, role } : u));
      toast({ title: "Role updated", description: `User role changed to ${role}` });
    } catch {
      toast({ title: "Failed to update role", variant: "destructive" });
    }
  };

  const handleInvite = async () => {
    if (!inviteEmail) return;
    setInviting(true);
    try {
      await authApi.inviteUser({ email: inviteEmail, role: inviteRole });
      toast({ title: "Invitation sent", description: `Invite sent to ${inviteEmail}` });
      setInviteOpen(false);
      setInviteEmail("");
      loadUsers();
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Failed to send invite";
      toast({ title: "Invite failed", description: msg, variant: "destructive" });
    } finally {
      setInviting(false);
    }
  };

  const filtered = users.filter((u) =>
    u.name?.toLowerCase().includes(search.toLowerCase()) ||
    u.email?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="flex flex-col h-full">
      <Header title="Users" description="Manage team members and their roles" />

      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        {/* Stats */}
        <div className="grid grid-cols-3 gap-4">
          {ROLES.map((role) => {
            const count = users.filter((u) => u.role === role).length;
            const Icon = roleIcons[role];
            return (
              <Card key={role} className="border-slate-700/50 bg-slate-800/50">
                <CardContent className="flex items-center gap-4 p-6">
                  <div className="rounded-lg bg-slate-700/50 p-3"><Icon className="h-5 w-5 text-primary" /></div>
                  <div>
                    <p className="text-2xl font-bold text-white">{count}</p>
                    <p className="text-sm capitalize text-slate-400">{role}s</p>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Users table */}
        <Card className="border-slate-700/50 bg-slate-800/50">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-white">Team Members ({users.length})</CardTitle>
            <div className="flex items-center gap-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <Input
                  placeholder="Search users..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-9 w-56 border-slate-600 bg-slate-700/50 text-white placeholder:text-slate-500"
                />
              </div>
              <Button onClick={() => setInviteOpen(true)} className="gap-2">
                <UserPlus className="h-4 w-4" /> Invite User
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="py-12 text-center text-slate-400">Loading users...</div>
            ) : filtered.length === 0 ? (
              <div className="py-12 text-center text-slate-400">No users found</div>
            ) : (
              <div className="divide-y divide-slate-700/50">
                {filtered.map((user) => {
                  const initials = user.name?.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2) || "?";
                  return (
                    <div key={user.id} className="flex items-center gap-4 py-4">
                      <Avatar className="h-10 w-10">
                        <AvatarFallback className="bg-primary/20 text-primary text-sm">{initials}</AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-white">{user.name || "—"}</p>
                        <p className="text-sm text-slate-400">{user.email}</p>
                      </div>
                      <Select value={user.role} onValueChange={(v) => handleRoleChange(user.id, v as Role)}>
                        <SelectTrigger className="w-32 border-slate-600 bg-slate-700/50 text-white h-8 text-sm">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="bg-slate-800 border-slate-700 text-white">
                          {ROLES.map((r) => <SelectItem key={r} value={r} className="capitalize">{r}</SelectItem>)}
                        </SelectContent>
                      </Select>
                      <Badge variant={roleBadgeVariant[user.role]} className="capitalize w-20 justify-center">{user.role}</Badge>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-400 hover:text-white">
                            <MoreVertical className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="bg-slate-800 border-slate-700 text-white">
                          <DropdownMenuItem className="hover:bg-slate-700">View Profile</DropdownMenuItem>
                          <DropdownMenuItem className="hover:bg-slate-700">Send Message</DropdownMenuItem>
                          <DropdownMenuSeparator className="bg-slate-700" />
                          <DropdownMenuItem className="text-red-400 hover:bg-red-500/20 gap-2">
                            <Trash2 className="h-4 w-4" /> Remove
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Invite Dialog */}
      <Dialog open={inviteOpen} onOpenChange={setInviteOpen}>
        <DialogContent className="bg-slate-800 border-slate-700 text-white">
          <DialogHeader>
            <DialogTitle>Invite Team Member</DialogTitle>
            <DialogDescription className="text-slate-400">Send an invitation to join your organization.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label className="text-slate-300">Email Address</Label>
              <Input
                type="email"
                placeholder="colleague@company.com"
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                className="border-slate-600 bg-slate-700/50 text-white placeholder:text-slate-500"
              />
            </div>
            <div className="space-y-2">
              <Label className="text-slate-300">Role</Label>
              <Select value={inviteRole} onValueChange={(v) => setInviteRole(v as Role)}>
                <SelectTrigger className="border-slate-600 bg-slate-700/50 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-slate-800 border-slate-700 text-white">
                  {ROLES.map((r) => <SelectItem key={r} value={r} className="capitalize">{r}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setInviteOpen(false)} className="border-slate-600 text-slate-300">Cancel</Button>
            <Button onClick={handleInvite} disabled={inviting || !inviteEmail}>
              {inviting ? "Sending..." : "Send Invite"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
