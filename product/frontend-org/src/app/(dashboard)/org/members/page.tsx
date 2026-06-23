"use client";

import { useEffect, useState } from "react";
import { Header } from "@/components/layout/Header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { authApi } from "@/lib/api-client";
import { useToast } from "@/hooks/use-toast";
import { Users, UserPlus, Mail } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";

interface User { id: string; email: string; name: string; role: string; }

export default function OrgMembersPage() {
  const { user: currentUser } = useAuth();
  const { toast } = useToast();
  const [members, setMembers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState("viewer");
  const [inviting, setInviting] = useState(false);

  useEffect(() => {
    authApi.users()
      .then(setMembers)
      .catch(() => toast({ title: "Failed to load members", variant: "destructive" }))
      .finally(() => setLoading(false));
  }, []);

  const handleInvite = async () => {
    if (!inviteEmail) return;
    setInviting(true);
    try {
      await authApi.inviteUser({ email: inviteEmail, role: inviteRole });
      toast({ title: "Invite sent!", description: `Invitation sent to ${inviteEmail}` });
      setInviteOpen(false);
      setInviteEmail("");
    } catch (e: unknown) {
      toast({ title: "Failed", description: e instanceof Error ? e.message : "Could not send invite", variant: "destructive" });
    } finally {
      setInviting(false);
    }
  };

  return (
    <div className="flex flex-col h-full">
      <Header title="Members" description={`${currentUser?.org_name || "Your organization"} team members`} />

      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        <Card className="border-slate-700/50 bg-slate-800/50">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-white flex items-center gap-2">
              <Users className="h-5 w-5 text-primary" /> Team ({members.length})
            </CardTitle>
            <Button onClick={() => setInviteOpen(true)} className="gap-2">
              <UserPlus className="h-4 w-4" /> Invite Member
            </Button>
          </CardHeader>
          <CardContent>
            {loading ? (
              <p className="text-slate-400 py-8 text-center">Loading members...</p>
            ) : (
              <div className="divide-y divide-slate-700/50">
                {members.map((member) => {
                  const initials = member.name?.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2) || "?";
                  const isCurrentUser = member.id === currentUser?.id;
                  return (
                    <div key={member.id} className="flex items-center gap-4 py-4">
                      <Avatar className="h-10 w-10">
                        <AvatarFallback className="bg-primary/20 text-primary text-sm">{initials}</AvatarFallback>
                      </Avatar>
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <p className="font-medium text-white">{member.name || "—"}</p>
                          {isCurrentUser && <Badge variant="outline" className="text-[10px] border-primary text-primary">You</Badge>}
                        </div>
                        <p className="text-sm text-slate-400 flex items-center gap-1">
                          <Mail className="h-3 w-3" /> {member.email}
                        </p>
                      </div>
                      <Badge variant={member.role === "admin" ? "default" : member.role === "manager" ? "secondary" : "outline"} className="capitalize">
                        {member.role}
                      </Badge>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Pending invites placeholder */}
        <Card className="border-slate-700/50 bg-slate-800/50">
          <CardHeader>
            <CardTitle className="text-white text-base">Pending Invitations</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-slate-400 text-sm py-4 text-center">No pending invitations</p>
          </CardContent>
        </Card>
      </div>

      <Dialog open={inviteOpen} onOpenChange={setInviteOpen}>
        <DialogContent className="bg-slate-800 border-slate-700 text-white">
          <DialogHeader>
            <DialogTitle>Invite Member</DialogTitle>
            <DialogDescription className="text-slate-400">Invite someone to join your organization.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label className="text-slate-300">Email</Label>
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
              <Select value={inviteRole} onValueChange={setInviteRole}>
                <SelectTrigger className="border-slate-600 bg-slate-700/50 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-slate-800 border-slate-700 text-white">
                  <SelectItem value="viewer">Viewer</SelectItem>
                  <SelectItem value="manager">Manager</SelectItem>
                  <SelectItem value="admin">Admin</SelectItem>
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
