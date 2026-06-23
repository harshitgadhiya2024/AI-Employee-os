"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { taskApi, authApi } from "@/lib/api-client";
import { useToast } from "@/hooks/use-toast";
import { X, Bot, Send, Loader2, GitBranch, ExternalLink, Circle, MessageSquare, CheckCircle2, AlertTriangle, Info, User } from "lucide-react";

interface TaskMessage {
  id: string;
  task_id: string;
  sender_type: "agent" | "human" | "system";
  sender_name: string;
  message_type: "message" | "question" | "pr_update" | "status_update" | "error";
  content: string;
  meta?: { pr_url?: string; branch?: string; pr_number?: number };
  created_at: string;
}

interface Task {
  id: string;
  title: string;
  description?: string;
  status: string;
  type?: string;
  priority?: string;
  assigned_agent?: string;
  project_id?: string;
  github_branch?: string;
  github_pr_url?: string;
  github_pr_number?: number;
  created_at?: string;
  updated_at?: string;
}

interface Props {
  task: Task;
  onClose: () => void;
  onTaskUpdated?: (task: Task) => void;
}

const STATUS_CONFIG: Record<string, { label: string; color: string; bg: string; dot: string }> = {
  backlog:       { label: "Backlog",       color: "text-slate-300",  bg: "bg-slate-700",      dot: "bg-slate-400" },
  todo:          { label: "To Do",         color: "text-sky-300",    bg: "bg-sky-900/50",     dot: "bg-sky-400" },
  planning:      { label: "Planning",      color: "text-blue-300",   bg: "bg-blue-900/50",    dot: "bg-blue-400" },
  in_progress:   { label: "In Progress",   color: "text-yellow-300", bg: "bg-yellow-900/50",  dot: "bg-yellow-400" },
  waiting_input: { label: "Waiting Input", color: "text-orange-300", bg: "bg-orange-900/50",  dot: "bg-orange-400" },
  review:        { label: "Review",        color: "text-purple-300", bg: "bg-purple-900/50",  dot: "bg-purple-400" },
  done:          { label: "Done",          color: "text-green-300",  bg: "bg-green-900/50",   dot: "bg-green-400" },
};

const STATUS_OPTIONS = ["backlog", "todo", "planning", "in_progress", "waiting_input", "review", "done"];

const PRIORITY_CONFIG: Record<string, { label: string; color: string; badge: string }> = {
  low:      { label: "Low",      color: "text-slate-400",  badge: "bg-slate-700/60 text-slate-300 border-slate-600" },
  medium:   { label: "Medium",   color: "text-yellow-400", badge: "bg-yellow-900/40 text-yellow-300 border-yellow-700/50" },
  high:     { label: "High",     color: "text-orange-400", badge: "bg-orange-900/40 text-orange-300 border-orange-700/50" },
  critical: { label: "Critical", color: "text-red-400",    badge: "bg-red-900/40 text-red-300 border-red-700/50" },
};

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function formatDate(iso: string) {
  const d = new Date(iso);
  const today = new Date();
  if (d.toDateString() === today.toDateString()) return `Today ${formatTime(iso)}`;
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  if (d.toDateString() === yesterday.toDateString()) return `Yesterday ${formatTime(iso)}`;
  return d.toLocaleDateString([], { month: "short", day: "numeric" }) + " " + formatTime(iso);
}

// Simple inline markdown renderer: **bold**, *italic*, `code`, line breaks
function renderMarkdown(text: string) {
  const parts: React.ReactNode[] = [];
  const lines = text.split("\n");

  lines.forEach((line, lineIdx) => {
    if (lineIdx > 0) parts.push(<br key={`br-${lineIdx}`} />);

    // Process inline tokens: **bold**, *italic*, `code`
    const regex = /(\*\*(.+?)\*\*|\*(.+?)\*|`(.+?)`)/g;
    let last = 0;
    let match;
    let keyIdx = 0;

    while ((match = regex.exec(line)) !== null) {
      if (match.index > last) parts.push(<span key={`${lineIdx}-t${keyIdx++}`}>{line.slice(last, match.index)}</span>);
      if (match[2] !== undefined) parts.push(<strong key={`${lineIdx}-b${keyIdx++}`} className="font-semibold text-white">{match[2]}</strong>);
      else if (match[3] !== undefined) parts.push(<em key={`${lineIdx}-i${keyIdx++}`}>{match[3]}</em>);
      else if (match[4] !== undefined) parts.push(<code key={`${lineIdx}-c${keyIdx++}`} className="rounded bg-black/30 px-1 py-0.5 font-mono text-xs text-slate-200">{match[4]}</code>);
      last = match.index + match[0].length;
    }
    if (last < line.length) parts.push(<span key={`${lineIdx}-tail`}>{line.slice(last)}</span>);
  });

  return <>{parts}</>;
}

// Detect if content is an error message
function isErrorContent(content: string) {
  return content.startsWith("❌") || content.toLowerCase().includes("ran into an error") || content.toLowerCase().includes("error while working");
}

function isSuccessContent(content: string) {
  return content.startsWith("✅") || content.toLowerCase().includes("task complete");
}

// ─── Avatars ──────────────────────────────────────────────────────────────────

function AgentAvatar({ name }: { name: string }) {
  const initial = name?.charAt(0)?.toUpperCase() ?? "A";
  return (
    <div className="h-8 w-8 rounded-full bg-gradient-to-br from-primary/30 to-primary/10 border border-primary/40 flex items-center justify-center shrink-0 shadow-sm">
      <Bot className="h-4 w-4 text-primary" />
    </div>
  );
}

function HumanAvatar({ name }: { name: string }) {
  return (
    <div className="h-8 w-8 rounded-full bg-gradient-to-br from-slate-600 to-slate-700 border border-slate-500 flex items-center justify-center shrink-0 shadow-sm">
      <span className="text-xs font-semibold text-white">{name?.charAt(0)?.toUpperCase() ?? "U"}</span>
    </div>
  );
}

// ─── Message Bubble ───────────────────────────────────────────────────────────

function MessageBubble({ msg }: { msg: TaskMessage }) {
  const isAgent = msg.sender_type === "agent";
  const isHuman = msg.sender_type === "human";
  const isSystem = msg.sender_type === "system";
  const isPR = msg.message_type === "pr_update";

  // System-only short events → centered pill
  if (isSystem) {
    return (
      <div className="flex justify-center my-3">
        <div className="flex items-center gap-2 rounded-full bg-slate-800/60 border border-slate-700/50 px-3 py-1 text-[11px] text-slate-500 max-w-[85%]">
          <Info className="h-3 w-3 shrink-0" />
          <span>{msg.content}</span>
          <span className="text-slate-600 shrink-0">{formatTime(msg.created_at)}</span>
        </div>
      </div>
    );
  }

  // Decide bubble style
  const isError = isErrorContent(msg.content);
  const isSuccess = isSuccessContent(msg.content);

  let bubbleBg = isAgent
    ? "bg-slate-800/80 border border-slate-700/60"
    : "bg-primary/20 border border-primary/30";

  if (isAgent && isError) bubbleBg = "bg-red-950/50 border border-red-800/50";
  if (isAgent && isSuccess) bubbleBg = "bg-green-950/50 border border-green-800/40";

  // Status update from agent: give a subtle left accent bar
  const isStatusUpdate = msg.message_type === "status_update";

  return (
    <div className={`flex gap-2.5 ${isHuman ? "flex-row-reverse" : "flex-row"} mb-3`}>
      {isAgent ? <AgentAvatar name={msg.sender_name} /> : <HumanAvatar name={msg.sender_name} />}

      <div className={`flex flex-col gap-1 max-w-[80%] ${isHuman ? "items-end" : "items-start"}`}>
        {/* Name + time */}
        <div className={`flex items-center gap-2 ${isHuman ? "flex-row-reverse" : ""}`}>
          <span className={`text-[11px] font-semibold ${isAgent ? "text-primary" : "text-slate-300"}`}>
            {msg.sender_name}
          </span>
          {isStatusUpdate && !isError && !isSuccess && (
            <span className="text-[9px] uppercase tracking-wide text-slate-600 font-medium px-1.5 py-0.5 rounded-full bg-slate-800 border border-slate-700/50">update</span>
          )}
          <span className="text-[10px] text-slate-600">{formatDate(msg.created_at)}</span>
        </div>

        {/* PR update bubble */}
        {isPR && msg.meta?.pr_url ? (
          <div className={`rounded-2xl ${isHuman ? "rounded-tr-sm" : "rounded-tl-sm"} px-4 py-3 text-sm ${bubbleBg} ${isStatusUpdate && !isError && !isSuccess ? "border-l-2 border-l-primary/50" : ""}`}>
            <p className="text-sm text-slate-200 leading-relaxed mb-3">{renderMarkdown(msg.content)}</p>
            <a
              href={msg.meta.pr_url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-lg bg-primary/20 border border-primary/40 px-3 py-2 text-xs text-primary hover:bg-primary/30 transition-colors"
            >
              <GitBranch className="h-3.5 w-3.5" />
              View Pull Request #{msg.meta.pr_number}
              <ExternalLink className="h-3 w-3" />
            </a>
            {msg.meta.branch && (
              <p className="mt-2 text-xs text-slate-500 flex items-center gap-1">
                <GitBranch className="h-3 w-3" /> {msg.meta.branch}
              </p>
            )}
          </div>
        ) : (
          <div className={`
            rounded-2xl ${isHuman ? "rounded-tr-sm" : "rounded-tl-sm"}
            px-4 py-2.5 text-sm text-slate-200 leading-relaxed
            ${bubbleBg}
            ${isStatusUpdate && !isError && !isSuccess && isAgent ? "border-l-[3px] border-l-primary/60" : ""}
          `}>
            {/* Icon prefix for error/success */}
            {isError && (
              <div className="flex items-center gap-1.5 mb-1.5">
                <AlertTriangle className="h-3.5 w-3.5 text-red-400 shrink-0" />
                <span className="text-[11px] font-semibold text-red-400 uppercase tracking-wide">Error</span>
              </div>
            )}
            {isSuccess && (
              <div className="flex items-center gap-1.5 mb-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-green-400 shrink-0" />
                <span className="text-[11px] font-semibold text-green-400 uppercase tracking-wide">Complete</span>
              </div>
            )}
            <p className="whitespace-pre-wrap">{renderMarkdown(msg.content)}</p>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Date divider ─────────────────────────────────────────────────────────────

function DateDivider({ label }: { label: string }) {
  return (
    <div className="flex items-center gap-3 my-4">
      <div className="flex-1 h-px bg-slate-700/50" />
      <span className="text-[10px] text-slate-600 font-medium px-2 uppercase tracking-wider">{label}</span>
      <div className="flex-1 h-px bg-slate-700/50" />
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function TaskDetailModal({ task: initialTask, onClose, onTaskUpdated }: Props) {
  const { toast } = useToast();
  const [task, setTask] = useState<Task>(initialTask);
  const [messages, setMessages] = useState<TaskMessage[]>([]);
  const [msgInput, setMsgInput] = useState("");
  const [sending, setSending] = useState(false);
  const [currentUser, setCurrentUser] = useState<{ name?: string; email?: string } | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const loadMessages = useCallback(async () => {
    try {
      const msgs = await taskApi.messages(task.id);
      setMessages(Array.isArray(msgs) ? msgs : []);
    } catch { /* silent */ }
  }, [task.id]);

  useEffect(() => {
    authApi.me().then((u) => setCurrentUser(u)).catch(() => {});
    loadMessages();
    pollRef.current = setInterval(loadMessages, 5000);
    return () => { if (pollRef.current) clearInterval(pollRef.current); };
  }, [loadMessages]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = async () => {
    if (!msgInput.trim()) return;
    setSending(true);
    const content = msgInput.trim();
    setMsgInput("");
    try {
      await taskApi.postMessage(task.id, {
        sender_type: "human",
        sender_name: currentUser?.name || currentUser?.email || "You",
        message_type: "message",
        content,
      });
      await loadMessages();
    } catch {
      toast({ title: "Failed to send message", variant: "destructive" });
      setMsgInput(content);
    } finally {
      setSending(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleStatusChange = async (newStatus: string) => {
    try {
      const updated = await taskApi.updateTask(task.id, { status: newStatus });
      setTask(updated);
      onTaskUpdated?.(updated);
    } catch (e: unknown) {
      toast({ title: "Failed to update status", description: e instanceof Error ? e.message : "", variant: "destructive" });
    }
  };

  const sc = STATUS_CONFIG[task.status] ?? STATUS_CONFIG.backlog;
  const pc = PRIORITY_CONFIG[task.priority ?? "medium"] ?? PRIORITY_CONFIG.medium;

  // Group messages by day for date dividers
  const groupedMessages = messages.reduce<{ date: string; msgs: TaskMessage[] }[]>((groups, msg) => {
    const d = new Date(msg.created_at);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(today.getDate() - 1);
    let label = d.toDateString() === today.toDateString()
      ? "Today"
      : d.toDateString() === yesterday.toDateString()
      ? "Yesterday"
      : d.toLocaleDateString([], { weekday: "long", month: "short", day: "numeric" });

    const last = groups[groups.length - 1];
    if (last?.date === label) { last.msgs.push(msg); }
    else { groups.push({ date: label, msgs: [msg] }); }
    return groups;
  }, []);

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/70 backdrop-blur-sm overflow-y-auto py-8"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div
        className="relative bg-slate-900 border border-slate-700/80 rounded-2xl shadow-2xl w-full max-w-6xl mx-4 flex overflow-hidden"
        style={{ minHeight: "600px", maxHeight: "calc(100vh - 64px)" }}
      >
        {/* ── Left panel: Task details ──────────────────────────────────── */}
        <div className="flex flex-col flex-1 overflow-y-auto border-r border-slate-700/50">

          {/* Header */}
          <div className="flex items-start justify-between gap-4 px-7 pt-6 pb-4 border-b border-slate-700/40">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-2 flex-wrap">
                {task.type === "bug" && (
                  <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold bg-red-900/60 text-red-300 border border-red-700/50">Bug</span>
                )}
                <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${sc.bg} ${sc.color} border border-slate-700/50`}>
                  <span className={`h-1.5 w-1.5 rounded-full ${sc.dot}`} />
                  {sc.label}
                </span>
                <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold ${pc.badge}`}>
                  {pc.label}
                </span>
              </div>
              <h2 className="text-xl font-semibold text-white leading-snug">{task.title}</h2>
            </div>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-500 hover:text-white hover:bg-slate-700/50 transition-colors shrink-0"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Meta grid */}
          <div className="px-7 py-4 grid grid-cols-2 gap-x-8 gap-y-3 border-b border-slate-700/40">
            {/* Status */}
            <div className="flex items-center gap-3">
              <span className="text-xs text-slate-500 w-20 shrink-0">Status</span>
              <Select value={task.status} onValueChange={handleStatusChange}>
                <SelectTrigger className="h-7 text-xs border-slate-700 bg-slate-800/50 text-white w-36">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-slate-800 border-slate-700 text-white">
                  {STATUS_OPTIONS.map((s) => {
                    const cfg = STATUS_CONFIG[s];
                    return (
                      <SelectItem key={s} value={s} className="text-xs">
                        <span className={`flex items-center gap-2 ${cfg?.color}`}>
                          <span className={`h-2 w-2 rounded-full ${cfg?.dot}`} />
                          {cfg?.label ?? s}
                        </span>
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
            </div>

            {/* Assigned */}
            <div className="flex items-center gap-3">
              <span className="text-xs text-slate-500 w-20 shrink-0">Assigned</span>
              <span className="text-xs text-white flex items-center gap-1.5">
                {task.assigned_agent
                  ? <><Bot className="h-3.5 w-3.5 text-primary" />{task.assigned_agent} agent</>
                  : <span className="text-slate-500">Unassigned</span>}
              </span>
            </div>

            {/* Priority */}
            <div className="flex items-center gap-3">
              <span className="text-xs text-slate-500 w-20 shrink-0">Priority</span>
              <span className={`text-xs font-semibold ${pc.color}`}>{pc.label}</span>
            </div>

            {/* Created */}
            <div className="flex items-center gap-3">
              <span className="text-xs text-slate-500 w-20 shrink-0">Created</span>
              <span className="text-xs text-slate-400">
                {task.created_at ? new Date(task.created_at).toLocaleDateString([], { day: "numeric", month: "short", year: "numeric" }) : "—"}
              </span>
            </div>

            {task.github_branch && (
              <div className="flex items-center gap-3 col-span-2">
                <span className="text-xs text-slate-500 w-20 shrink-0">Branch</span>
                <span className="text-xs text-slate-300 font-mono flex items-center gap-1.5">
                  <GitBranch className="h-3.5 w-3.5 text-slate-500" /> {task.github_branch}
                </span>
              </div>
            )}

            {task.github_pr_url && (
              <div className="flex items-center gap-3 col-span-2">
                <span className="text-xs text-slate-500 w-20 shrink-0">Pull Request</span>
                <a href={task.github_pr_url} target="_blank" rel="noreferrer"
                  className="text-xs text-primary hover:underline flex items-center gap-1">
                  PR #{task.github_pr_number} <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            )}
          </div>

          {/* Description */}
          <div className="px-7 py-5 flex-1">
            <Label className="text-xs font-medium text-slate-400 uppercase tracking-wide mb-3 block">Description</Label>
            {task.description ? (
              <p className="text-sm text-slate-300 leading-relaxed whitespace-pre-wrap">{task.description}</p>
            ) : (
              <p className="text-sm text-slate-600 italic">No description provided.</p>
            )}
          </div>
        </div>

        {/* ── Right panel: Chat ─────────────────────────────────────────── */}
        <div className="flex flex-col w-[400px] shrink-0 bg-slate-900/50">

          {/* Chat header */}
          <div className="flex items-center gap-2 px-5 py-4 border-b border-slate-700/40 bg-slate-900/80">
            <MessageSquare className="h-4 w-4 text-slate-400" />
            <span className="text-sm font-semibold text-white">Activity</span>
            {messages.length > 0 && (
              <span className="ml-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-primary/20 border border-primary/30 px-1.5 text-[10px] font-semibold text-primary">
                {messages.length}
              </span>
            )}
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto px-4 py-3 min-h-0">
            {messages.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full min-h-40 text-slate-600 gap-3">
                <div className="h-12 w-12 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center">
                  <Bot className="h-6 w-6 opacity-40" />
                </div>
                <p className="text-xs text-center leading-relaxed">
                  No messages yet.<br />
                  <span className="text-slate-700">Agent updates and replies will appear here.</span>
                </p>
              </div>
            ) : (
              groupedMessages.map(({ date, msgs }) => (
                <div key={date}>
                  <DateDivider label={date} />
                  {msgs.map((msg) => <MessageBubble key={msg.id} msg={msg} />)}
                </div>
              ))
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input area */}
          <div className="border-t border-slate-700/40 p-4 bg-slate-900/80">
            <div className="rounded-xl border border-slate-700 bg-slate-800 focus-within:border-primary/50 focus-within:ring-1 focus-within:ring-primary/20 transition-all">
              <textarea
                ref={inputRef}
                value={msgInput}
                onChange={(e) => setMsgInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Reply to agent or add a comment..."
                rows={2}
                className="w-full rounded-t-xl bg-transparent px-3 pt-3 pb-1 text-sm text-white placeholder:text-slate-500 focus:outline-none resize-none"
              />
              <div className="flex items-center justify-between px-3 pb-2.5 pt-1">
                <span className="text-[10px] text-slate-600">Enter to send · Shift+Enter for new line</span>
                <Button
                  onClick={handleSend}
                  disabled={sending || !msgInput.trim()}
                  size="sm"
                  className="h-7 w-7 p-0 rounded-lg shrink-0"
                >
                  {sending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
