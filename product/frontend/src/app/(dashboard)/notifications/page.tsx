"use client";

import { useEffect, useState } from "react";
import { Header } from "@/components/layout/Header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { notifApi } from "@/lib/api-client";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { Bell, CheckCheck, Bot, AlertCircle, Info, CheckCircle2, Loader2 } from "lucide-react";

interface Notification {
  id: string;
  type?: "info" | "success" | "warning" | "error";
  title?: string;
  message: string;
  read?: boolean;
  created_at?: string;
  user_id?: string;
  task_id?: string;
  agent?: string;
}

const TYPE_ICONS: Record<string, React.ElementType> = {
  info: Info, success: CheckCircle2, warning: AlertCircle, error: AlertCircle,
};
const TYPE_COLORS: Record<string, string> = {
  info: "text-blue-400", success: "text-green-400", warning: "text-yellow-400", error: "text-red-400",
};

export default function NotificationsPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | "unread">("all");

  useEffect(() => {
    if (!user?.id) return;
    notifApi.inbox(user.id)
      .then((data) => {
        const items = Array.isArray(data) ? data : data?.notifications || [];
        setNotifications(items);
      })
      .catch(() => toast({ title: "Failed to load notifications", variant: "destructive" }))
      .finally(() => setLoading(false));
  }, [user?.id]);

  const unreadCount = notifications.filter((n) => !n.read).length;
  const displayed = filter === "unread" ? notifications.filter((n) => !n.read) : notifications;

  const markAllRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    toast({ title: "All notifications marked as read" });
  };

  return (
    <div className="flex flex-col h-full">
      <Header title="Notifications" description="Stay updated on agent activity and system events" />

      <div className="flex-1 overflow-y-auto p-6 space-y-4">
        {/* Toolbar */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex rounded-lg border border-slate-700/50 bg-slate-800/50 p-1 gap-1">
              {(["all", "unread"] as const).map((f) => (
                <button
                  key={f}
                  onClick={() => setFilter(f)}
                  className={`px-3 py-1 text-sm rounded-md transition-colors capitalize ${
                    filter === f ? "bg-primary text-white" : "text-slate-400 hover:text-white"
                  }`}
                >
                  {f}
                  {f === "unread" && unreadCount > 0 && (
                    <Badge className="ml-1.5 h-4 w-4 p-0 justify-center text-[10px]">{unreadCount}</Badge>
                  )}
                </button>
              ))}
            </div>
          </div>
          {unreadCount > 0 && (
            <Button variant="ghost" onClick={markAllRead} className="text-slate-400 hover:text-white gap-2 text-sm">
              <CheckCheck className="h-4 w-4" /> Mark all read
            </Button>
          )}
        </div>

        {/* Notifications list */}
        <Card className="border-slate-700/50 bg-slate-800/50">
          <CardHeader className="pb-3">
            <CardTitle className="text-white flex items-center gap-2 text-base">
              <Bell className="h-4 w-4 text-primary" />
              {filter === "unread" ? `Unread (${unreadCount})` : `All Notifications (${notifications.length})`}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {loading ? (
              <div className="flex items-center justify-center py-16 text-slate-400">
                <Loader2 className="h-5 w-5 animate-spin mr-2" /> Loading notifications...
              </div>
            ) : displayed.length === 0 ? (
              <div className="flex flex-col items-center gap-3 py-16 text-slate-500">
                <Bell className="h-10 w-10 text-slate-700" />
                <p className="text-sm">{filter === "unread" ? "No unread notifications" : "No notifications yet"}</p>
              </div>
            ) : (
              <div className="divide-y divide-slate-700/30">
                {displayed.map((notif) => {
                  const Icon = TYPE_ICONS[notif.type || "info"] || Info;
                  const color = TYPE_COLORS[notif.type || "info"] || "text-blue-400";
                  return (
                    <div
                      key={notif.id}
                      className={`flex items-start gap-4 px-6 py-4 transition-colors hover:bg-slate-700/20 ${
                        !notif.read ? "bg-primary/5 border-l-2 border-primary" : ""
                      }`}
                    >
                      <div className={`mt-0.5 shrink-0 ${color}`}>
                        {notif.agent ? <Bot className="h-5 w-5" /> : <Icon className="h-5 w-5" />}
                      </div>
                      <div className="flex-1 min-w-0">
                        {notif.title && (
                          <p className="font-medium text-white text-sm">{notif.title}</p>
                        )}
                        <p className="text-sm text-slate-300 mt-0.5">{notif.message}</p>
                        <div className="flex items-center gap-3 mt-1.5">
                          {notif.agent && (
                            <span className="text-xs text-primary flex items-center gap-1">
                              <Bot className="h-3 w-3" /> {notif.agent}
                            </span>
                          )}
                          {notif.created_at && (
                            <span className="text-xs text-slate-500">
                              {new Date(notif.created_at).toLocaleString()}
                            </span>
                          )}
                        </div>
                      </div>
                      {!notif.read && (
                        <div className="mt-1.5 h-2 w-2 rounded-full bg-primary shrink-0" />
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
