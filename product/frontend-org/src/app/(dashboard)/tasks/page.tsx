"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Header } from "@/components/layout/Header";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { taskApi } from "@/lib/api-client";
import { useToast } from "@/hooks/use-toast";
import { Plus, Bot, Clock, AlertCircle, CheckCircle2, ListTodo, LayoutGrid, Loader2, ChevronRight, User, Bug, CalendarDays, Archive, BookOpen, GripVertical } from "lucide-react";
import TaskDetailModal from "./TaskDetailModal";

type TaskStatus = "backlog" | "todo" | "planning" | "in_progress" | "review" | "done";

interface Task {
  id: string;
  title: string;
  description?: string;
  status: string;
  type?: string;
  assigned_agent?: string;
  priority?: string;
  project_id?: string;
  github_branch?: string;
  github_pr_url?: string;
  github_pr_number?: number;
  created_at?: string;
  updated_at?: string;
}

interface Project { id: string; name: string; }

const STATUS_COLS: { key: TaskStatus; label: string; color: string; dotColor: string; icon: React.ElementType }[] = [
  { key: "backlog",     label: "Backlog",     color: "border-slate-500",  dotColor: "bg-slate-400",   icon: Archive },
  { key: "todo",        label: "To Do",       color: "border-sky-500",    dotColor: "bg-sky-400",     icon: User },
  { key: "planning",    label: "Planning",    color: "border-blue-500",   dotColor: "bg-blue-400",    icon: BookOpen },
  { key: "in_progress", label: "In Progress", color: "border-yellow-500", dotColor: "bg-yellow-400",  icon: Loader2 },
  { key: "review",      label: "Review",      color: "border-purple-500", dotColor: "bg-purple-400",  icon: AlertCircle },
  { key: "done",        label: "Done",        color: "border-green-500",  dotColor: "bg-green-400",   icon: CheckCircle2 },
];

const STATUS_OPTIONS = [
  { value: "backlog",     label: "Backlog",     dot: "bg-slate-400" },
  { value: "todo",        label: "To Do",       dot: "bg-sky-400" },
  { value: "planning",    label: "Planning",    dot: "bg-blue-400" },
  { value: "in_progress", label: "In Progress", dot: "bg-yellow-400" },
  { value: "review",      label: "Review",      dot: "bg-purple-400" },
  { value: "done",        label: "Done",        dot: "bg-green-400" },
];

const PRIORITY_COLORS: Record<string, string> = {
  critical: "destructive", high: "warning", medium: "secondary", low: "outline",
};

const AGENTS = ["pm", "backend", "frontend", "qa", "security", "reviewer"];

// ─── Task Card ────────────────────────────────────────────────────────────────

interface TaskCardProps {
  task: Task;
  isDragging: boolean;
  onClick: () => void;
  onDragStart: (e: React.DragEvent, task: Task) => void;
  onDragEnd: () => void;
}

function TaskCard({ task, isDragging, onClick, onDragStart, onDragEnd }: TaskCardProps) {
  return (
    <div
      draggable
      onDragStart={(e) => onDragStart(e, task)}
      onDragEnd={onDragEnd}
      onClick={onClick}
      className={`
        rounded-lg border border-slate-700/50 bg-slate-900/60 p-3 space-y-2
        hover:border-slate-600 hover:bg-slate-800/60 transition-all
        cursor-grab active:cursor-grabbing group select-none
        ${isDragging ? "opacity-40 scale-95 border-dashed" : ""}
      `}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-1.5 flex-1 min-w-0">
          <GripVertical className="h-3.5 w-3.5 text-slate-600 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity" />
          <p className="text-sm font-medium text-white leading-snug line-clamp-2">{task.title}</p>
        </div>
        {task.priority && (
          <Badge
            variant={PRIORITY_COLORS[task.priority] as "default" | "secondary" | "destructive" | "outline" | "warning"}
            className="text-[10px] shrink-0"
          >
            {task.priority}
          </Badge>
        )}
      </div>
      {task.description && <p className="text-xs text-slate-400 line-clamp-2 pl-5">{task.description}</p>}
      <div className="flex items-center justify-between pl-5">
        {task.assigned_agent ? (
          <span className="flex items-center gap-1 text-xs text-primary">
            <Bot className="h-3 w-3" /> {task.assigned_agent}
          </span>
        ) : (
          <span className="text-xs text-slate-500">Unassigned</span>
        )}
        <span className="text-[10px] text-slate-600 flex items-center gap-1">
          <Clock className="h-3 w-3" />
          {task.created_at ? new Date(task.created_at).toLocaleDateString() : "—"}
        </span>
      </div>
    </div>
  );
}

// ─── Kanban Column ────────────────────────────────────────────────────────────

interface KanbanColumnProps {
  col: typeof STATUS_COLS[0];
  tasks: Task[];
  draggingTaskId: string | null;
  isDragOver: boolean;
  onTaskClick: (t: Task) => void;
  onDragStart: (e: React.DragEvent, task: Task) => void;
  onDragEnd: () => void;
  onDragOver: (e: React.DragEvent) => void;
  onDragEnter: (e: React.DragEvent) => void;
  onDragLeave: (e: React.DragEvent) => void;
  onDrop: (e: React.DragEvent) => void;
}

function KanbanColumn({
  col, tasks, draggingTaskId, isDragOver,
  onTaskClick, onDragStart, onDragEnd,
  onDragOver, onDragEnter, onDragLeave, onDrop,
}: KanbanColumnProps) {
  return (
    <div className="flex flex-col min-w-[240px] w-64 shrink-0">
      {/* Column header */}
      <div className={`mb-3 flex items-center justify-between rounded-lg border-l-4 ${col.color} bg-slate-800/50 px-3 py-2`}>
        <div className="flex items-center gap-2">
          <col.icon className="h-4 w-4 text-slate-300" />
          <span className="text-sm font-medium text-white">{col.label}</span>
        </div>
        <Badge variant="secondary" className="text-xs">{tasks.length}</Badge>
      </div>

      {/* Drop zone */}
      <div
        onDragOver={onDragOver}
        onDragEnter={onDragEnter}
        onDragLeave={onDragLeave}
        onDrop={onDrop}
        className={`
          flex flex-col gap-2 min-h-[120px] flex-1 rounded-lg transition-all duration-150 p-1
          ${isDragOver
            ? `border-2 border-dashed ${col.color.replace("border-", "border-")} bg-slate-800/30`
            : "border-2 border-transparent"
          }
        `}
      >
        {tasks.map((t) => (
          <TaskCard
            key={t.id}
            task={t}
            isDragging={draggingTaskId === t.id}
            onClick={() => onTaskClick(t)}
            onDragStart={onDragStart}
            onDragEnd={onDragEnd}
          />
        ))}

        {/* Empty state / drop hint */}
        {tasks.length === 0 && (
          <div className={`
            flex flex-col items-center justify-center rounded-lg py-8 text-slate-600 transition-all
            ${isDragOver
              ? `border-2 border-dashed ${col.color} text-slate-400 bg-slate-800/20`
              : "border border-dashed border-slate-700/50"
            }
          `}>
            {isDragOver
              ? <p className="text-xs font-medium text-slate-300">Drop here</p>
              : <p className="text-xs">No tasks</p>
            }
          </div>
        )}

        {/* Drop indicator at bottom when column has tasks */}
        {tasks.length > 0 && isDragOver && (
          <div className={`h-1 rounded-full ${col.dotColor} opacity-60 mt-1`} />
        )}
      </div>
    </div>
  );
}

// ─── Tasks Page ───────────────────────────────────────────────────────────────

export default function TasksPage() {
  const { toast } = useToast();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [selectedProject, setSelectedProject] = useState<string>("all");
  const [submitting, setSubmitting] = useState(false);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);

  // Drag state
  const draggingTask = useRef<Task | null>(null);
  const [draggingTaskId, setDraggingTaskId] = useState<string | null>(null);
  const [dragOverStatus, setDragOverStatus] = useState<string | null>(null);

  const EMPTY_FORM = { type: "task", status: "todo", due_date: "", title: "", description: "", project_id: "", priority: "medium", assigned_agent: "" };
  const [form, setForm] = useState(EMPTY_FORM);

  const handleTypeChange = (newType: string) => {
    setForm((prev) => ({ ...prev, type: newType, status: newType === "bug" ? "backlog" : "todo" }));
  };

  const loadData = useCallback(async () => {
    try {
      const [t, p] = await Promise.all([
        taskApi.tasks(selectedProject !== "all" ? selectedProject : undefined),
        taskApi.projects(),
      ]);
      setTasks(Array.isArray(t) ? t : []);
      setProjects(Array.isArray(p) ? p : []);
    } catch {
      toast({ title: "Failed to load tasks", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  }, [selectedProject]);

  useEffect(() => { loadData(); }, [loadData]);

  const handleCreate = async () => {
    if (!form.title) return;
    setSubmitting(true);
    try {
      await taskApi.createTask({ ...form, project_id: form.project_id || projects[0]?.id });
      toast({ title: "Task created" });
      setCreateOpen(false);
      setForm(EMPTY_FORM);
      loadData();
    } catch (e: unknown) {
      toast({ title: "Failed to create task", description: e instanceof Error ? e.message : "", variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  };

  // ─── Drag & Drop handlers ─────────────────────────────────────────────────

  const handleDragStart = (e: React.DragEvent, task: Task) => {
    draggingTask.current = task;
    setDraggingTaskId(task.id);
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", task.id);
  };

  const handleDragEnd = () => {
    draggingTask.current = null;
    setDraggingTaskId(null);
    setDragOverStatus(null);
  };

  const handleColumnDragOver = (e: React.DragEvent, status: string) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    if (dragOverStatus !== status) setDragOverStatus(status);
  };

  const handleColumnDragEnter = (e: React.DragEvent, status: string) => {
    e.preventDefault();
    setDragOverStatus(status);
  };

  const handleColumnDragLeave = (e: React.DragEvent) => {
    // Only clear if the pointer truly left the column (not into a child element)
    if (!e.currentTarget.contains(e.relatedTarget as Node)) {
      setDragOverStatus(null);
    }
  };

  const handleDrop = async (e: React.DragEvent, targetStatus: string) => {
    e.preventDefault();
    setDragOverStatus(null);

    const task = draggingTask.current;
    draggingTask.current = null;
    setDraggingTaskId(null);

    if (!task || task.status === targetStatus) return;

    // Optimistic update
    const previousStatus = task.status;
    setTasks((prev) => prev.map((t) => t.id === task.id ? { ...t, status: targetStatus } : t));

    try {
      await taskApi.updateTask(task.id, { status: targetStatus });
      toast({
        title: "Task moved",
        description: `"${task.title}" → ${STATUS_COLS.find((c) => c.key === targetStatus)?.label}`,
      });
    } catch (err: unknown) {
      // Revert on failure
      setTasks((prev) => prev.map((t) => t.id === task.id ? { ...t, status: previousStatus } : t));
      const msg = err instanceof Error ? err.message : "Invalid status transition";
      toast({ title: "Cannot move task", description: msg, variant: "destructive" });
    }
  };

  // ─────────────────────────────────────────────────────────────────────────

  const byStatus = (status: string) => tasks.filter((t) => t.status === status);

  const statusDot = (status: string) => {
    const opt = STATUS_OPTIONS.find((s) => s.value === status);
    return opt?.dot ?? "bg-slate-500";
  };

  return (
    <div className="flex flex-col h-full">
      <Header title="Tasks" description="Manage and track all AI agent tasks" />

      <div className="flex-1 overflow-hidden flex flex-col">
        {/* Toolbar */}
        <div className="flex items-center justify-between gap-4 border-b border-slate-700/50 px-6 py-3">
          <div className="flex items-center gap-3">
            <Select value={selectedProject} onValueChange={setSelectedProject}>
              <SelectTrigger className="w-48 border-slate-600 bg-slate-800/50 text-white h-8 text-sm">
                <SelectValue placeholder="All Projects" />
              </SelectTrigger>
              <SelectContent className="bg-slate-800 border-slate-700 text-white">
                <SelectItem value="all">All Projects</SelectItem>
                {projects.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
              </SelectContent>
            </Select>
            <Badge variant="secondary">{tasks.length} tasks</Badge>
          </div>
          <div className="flex gap-2">
            <Button onClick={() => setCreateOpen(true)} className="gap-2 h-8 text-sm">
              <Plus className="h-4 w-4" /> New Task
            </Button>
          </div>
        </div>

        {/* Views */}
        <Tabs defaultValue="kanban" className="flex-1 flex flex-col overflow-hidden">
          <div className="flex items-center gap-4 px-6 pt-3">
            <TabsList className="bg-slate-800/50 border border-slate-700/50 h-8">
              <TabsTrigger value="kanban" className="text-xs gap-1 h-6"><LayoutGrid className="h-3 w-3" /> Kanban</TabsTrigger>
              <TabsTrigger value="list" className="text-xs gap-1 h-6"><ListTodo className="h-3 w-3" /> List</TabsTrigger>
            </TabsList>
          </div>

          {/* Kanban view */}
          <TabsContent value="kanban" className="flex-1 overflow-x-auto overflow-y-hidden mt-0">
            {loading ? (
              <div className="flex items-center justify-center h-64 text-slate-400">
                <Loader2 className="h-6 w-6 animate-spin mr-2" /> Loading tasks...
              </div>
            ) : (
              <div className="flex gap-4 p-6 h-full items-start">
                {STATUS_COLS.map((col) => (
                  <KanbanColumn
                    key={col.key}
                    col={col}
                    tasks={byStatus(col.key)}
                    draggingTaskId={draggingTaskId}
                    isDragOver={dragOverStatus === col.key}
                    onTaskClick={setSelectedTask}
                    onDragStart={handleDragStart}
                    onDragEnd={handleDragEnd}
                    onDragOver={(e) => handleColumnDragOver(e, col.key)}
                    onDragEnter={(e) => handleColumnDragEnter(e, col.key)}
                    onDragLeave={handleColumnDragLeave}
                    onDrop={(e) => handleDrop(e, col.key)}
                  />
                ))}
              </div>
            )}
          </TabsContent>

          {/* List view */}
          <TabsContent value="list" className="flex-1 overflow-y-auto mt-0">
            <div className="p-6 space-y-2">
              {loading ? (
                <div className="text-slate-400 text-center py-12">
                  <Loader2 className="h-6 w-6 animate-spin mx-auto mb-2" /> Loading...
                </div>
              ) : tasks.length === 0 ? (
                <div className="text-slate-400 text-center py-12">No tasks yet. Create one to get started.</div>
              ) : tasks.map((task) => (
                <Card key={task.id} onClick={() => setSelectedTask(task)} className="border-slate-700/50 bg-slate-800/50 hover:border-slate-600 transition-colors cursor-pointer">
                  <CardContent className="flex items-center gap-4 p-4">
                    <div className={`h-2 w-2 rounded-full shrink-0 ${statusDot(task.status)}`} />
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-white truncate">{task.title}</p>
                      {task.description && <p className="text-xs text-slate-400 truncate mt-0.5">{task.description}</p>}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {task.assigned_agent && (
                        <Badge variant="outline" className="border-primary/50 text-primary text-xs gap-1">
                          <Bot className="h-3 w-3" /> {task.assigned_agent}
                        </Badge>
                      )}
                      <Badge variant={task.status === "done" ? "success" : task.status === "in_progress" ? "warning" : "secondary"} className="text-xs capitalize">
                        {STATUS_OPTIONS.find((s) => s.value === task.status)?.label ?? task.status.replace("_", " ")}
                      </Badge>
                      {task.priority && <Badge variant={PRIORITY_COLORS[task.priority] as "default"} className="text-xs capitalize">{task.priority}</Badge>}
                    </div>
                    <ChevronRight className="h-4 w-4 text-slate-500" />
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>
        </Tabs>
      </div>

      {/* Task Detail Modal */}
      {selectedTask && (
        <TaskDetailModal
          task={selectedTask}
          onClose={() => setSelectedTask(null)}
          onTaskUpdated={(updated) => {
            setTasks((prev) => prev.map((t) => t.id === updated.id ? { ...t, ...updated } : t));
            setSelectedTask(updated);
          }}
        />
      )}

      {/* Create Task Dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent
          className="bg-slate-900 border-slate-700 text-white !max-w-[70vw] w-[70vw] p-0 overflow-hidden"
          onPointerDownOutside={(e) => e.preventDefault()}
          onInteractOutside={(e) => e.preventDefault()}
        >
          <div className="flex items-center justify-between px-6 pt-5 pb-4 border-b border-slate-700/60">
            <DialogTitle className="text-base font-semibold text-white">Create Task</DialogTitle>
            <DialogDescription className="sr-only">Add a new task for your AI agents</DialogDescription>
          </div>

          <div className="px-6 py-5 space-y-5 max-h-[80vh] overflow-y-auto">
            {/* Row 1: Type + Due Date + Status */}
            <div className="flex items-end gap-4">
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-slate-400 uppercase tracking-wide">Type</Label>
                <div className="flex rounded-lg border border-slate-700 overflow-hidden">
                  <button type="button" onClick={() => handleTypeChange("task")}
                    className={`flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium transition-colors ${form.type === "task" ? "bg-primary text-white" : "bg-slate-800 text-slate-400 hover:text-white"}`}>
                    <ListTodo className="h-3.5 w-3.5" /> Task
                  </button>
                  <button type="button" onClick={() => handleTypeChange("bug")}
                    className={`flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium transition-colors ${form.type === "bug" ? "bg-red-600 text-white" : "bg-slate-800 text-slate-400 hover:text-white"}`}>
                    <Bug className="h-3.5 w-3.5" /> Bug
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-slate-400 uppercase tracking-wide">Due Date</Label>
                <div className="relative">
                  <CalendarDays className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-500 pointer-events-none" />
                  <input type="date" value={form.due_date}
                    onChange={(e) => setForm({ ...form, due_date: e.target.value })}
                    className="pl-8 pr-3 py-1.5 rounded-lg border border-slate-700 bg-slate-800 text-sm text-white focus:outline-none focus:ring-2 focus:ring-primary/50 [color-scheme:dark]" />
                </div>
              </div>

              <div className="space-y-1.5 w-44">
                <Label className="text-xs font-medium text-slate-400 uppercase tracking-wide">Status</Label>
                <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
                  <SelectTrigger className="border-slate-700 bg-slate-800 text-white h-[34px] text-sm"><SelectValue /></SelectTrigger>
                  <SelectContent className="bg-slate-800 border-slate-700 text-white">
                    {STATUS_OPTIONS.map((s) => (
                      <SelectItem key={s.value} value={s.value}>
                        <span className="flex items-center gap-2"><span className={`h-2 w-2 rounded-full ${s.dot}`} />{s.label}</span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Title */}
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-slate-400 uppercase tracking-wide">Title <span className="text-red-400">*</span></Label>
              <Input placeholder="Enter task title..." value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="border-slate-700 bg-slate-800 text-white placeholder:text-slate-500 text-base h-10 focus-visible:ring-primary/50" />
            </div>

            {/* Description */}
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-slate-400 uppercase tracking-wide">Description</Label>
              <textarea placeholder="Write or type '/' for commands and AI actions..."
                value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })}
                rows={8}
                className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-primary/50 resize-none" />
            </div>

            {/* Row 3: Project + Priority + Agent */}
            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-slate-400 uppercase tracking-wide">Project</Label>
                <Select value={form.project_id} onValueChange={(v) => setForm({ ...form, project_id: v })}>
                  <SelectTrigger className="border-slate-700 bg-slate-800 text-white h-9 text-sm"><SelectValue placeholder="Select project" /></SelectTrigger>
                  <SelectContent className="bg-slate-800 border-slate-700 text-white">
                    {projects.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-slate-400 uppercase tracking-wide">Priority</Label>
                <Select value={form.priority} onValueChange={(v) => setForm({ ...form, priority: v })}>
                  <SelectTrigger className="border-slate-700 bg-slate-800 text-white h-9 text-sm"><SelectValue /></SelectTrigger>
                  <SelectContent className="bg-slate-800 border-slate-700 text-white">
                    <SelectItem value="low">🟢 Low</SelectItem>
                    <SelectItem value="medium">🟡 Medium</SelectItem>
                    <SelectItem value="high">🟠 High</SelectItem>
                    <SelectItem value="critical">🔴 Critical</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-slate-400 uppercase tracking-wide">Assign Agent</Label>
                <Select value={form.assigned_agent} onValueChange={(v) => setForm({ ...form, assigned_agent: v })}>
                  <SelectTrigger className="border-slate-700 bg-slate-800 text-white h-9 text-sm"><SelectValue placeholder="Auto-assign" /></SelectTrigger>
                  <SelectContent className="bg-slate-800 border-slate-700 text-white">
                    <SelectItem value="">Auto-assign</SelectItem>
                    {AGENTS.map((a) => <SelectItem key={a} value={a} className="capitalize">{a} agent</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-slate-700/60 bg-slate-900/80">
            <Button variant="outline" onClick={() => setCreateOpen(false)} className="border-slate-600 text-slate-300 hover:text-white">Cancel</Button>
            <Button onClick={handleCreate} disabled={submitting || !form.title} className="min-w-[120px]">
              {submitting ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Creating...</> : "Create Task"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
