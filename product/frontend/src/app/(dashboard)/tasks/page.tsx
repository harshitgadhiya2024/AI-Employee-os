"use client";

import { useCallback, useEffect, useState } from "react";
import { Header } from "@/components/layout/Header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { taskApi, pmApi } from "@/lib/api-client";
import { useToast } from "@/hooks/use-toast";
import { Plus, Bot, Clock, AlertCircle, CheckCircle2, ListTodo, LayoutGrid, Loader2, ChevronRight, User } from "lucide-react";

type TaskStatus = "backlog" | "assigned" | "in_progress" | "review" | "done" | "failed";

interface Task {
  id: string;
  title: string;
  description?: string;
  status: TaskStatus;
  assigned_agent?: string;
  priority?: "low" | "medium" | "high" | "critical";
  project_id?: string;
  created_at?: string;
  updated_at?: string;
}

interface Project { id: string; name: string; }

const STATUS_COLS: { key: TaskStatus; label: string; color: string; icon: React.ElementType }[] = [
  { key: "backlog",    label: "Backlog",     color: "border-slate-500",  icon: ListTodo },
  { key: "assigned",  label: "Assigned",    color: "border-blue-500",   icon: User },
  { key: "in_progress", label: "In Progress", color: "border-yellow-500", icon: Loader2 },
  { key: "review",    label: "Review",      color: "border-purple-500", icon: AlertCircle },
  { key: "done",      label: "Done",        color: "border-green-500",  icon: CheckCircle2 },
];

const PRIORITY_COLORS: Record<string, string> = {
  critical: "destructive", high: "warning", medium: "secondary", low: "outline",
};

const AGENTS = ["pm", "backend", "frontend", "qa", "security", "reviewer"];

function TaskCard({ task }: { task: Task }) {
  return (
    <div className="rounded-lg border border-slate-700/50 bg-slate-900/60 p-3 space-y-2 hover:border-slate-600 transition-colors cursor-pointer group">
      <div className="flex items-start justify-between gap-2">
        <p className="text-sm font-medium text-white leading-snug line-clamp-2">{task.title}</p>
        {task.priority && (
          <Badge variant={PRIORITY_COLORS[task.priority] as "default" | "secondary" | "destructive" | "outline" | "warning"} className="text-[10px] shrink-0">
            {task.priority}
          </Badge>
        )}
      </div>
      {task.description && <p className="text-xs text-slate-400 line-clamp-2">{task.description}</p>}
      <div className="flex items-center justify-between">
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

function KanbanColumn({ col, tasks }: { col: typeof STATUS_COLS[0]; tasks: Task[] }) {
  return (
    <div className="flex flex-col min-w-[240px] w-64 shrink-0">
      <div className={`mb-3 flex items-center justify-between rounded-lg border-l-4 ${col.color} bg-slate-800/50 px-3 py-2`}>
        <div className="flex items-center gap-2">
          <col.icon className="h-4 w-4 text-slate-300" />
          <span className="text-sm font-medium text-white">{col.label}</span>
        </div>
        <Badge variant="secondary" className="text-xs">{tasks.length}</Badge>
      </div>
      <div className="flex flex-col gap-2 min-h-[120px]">
        {tasks.map((t) => <TaskCard key={t.id} task={t} />)}
        {tasks.length === 0 && (
          <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-slate-700/50 py-8 text-slate-600">
            <p className="text-xs">No tasks</p>
          </div>
        )}
      </div>
    </div>
  );
}

export default function TasksPage() {
  const { toast } = useToast();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [aiBreakdownOpen, setAiBreakdownOpen] = useState(false);
  const [selectedProject, setSelectedProject] = useState<string>("all");
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({ title: "", description: "", priority: "medium", assigned_agent: "", project_id: "" });
  const [aiForm, setAiForm] = useState({ title: "", description: "", project_id: "" });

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
      setForm({ title: "", description: "", priority: "medium", assigned_agent: "", project_id: "" });
      loadData();
    } catch (e: unknown) {
      toast({ title: "Failed to create task", description: e instanceof Error ? e.message : "", variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  };

  const handleAiBreakdown = async () => {
    if (!aiForm.title) return;
    setSubmitting(true);
    try {
      const res = await pmApi.breakdown({
        project_id: aiForm.project_id || projects[0]?.id,
        title: aiForm.title,
        description: aiForm.description,
      });
      const count = res?.subtasks_generated || res?.tasks_created || 0;
      toast({ title: `AI created ${count} tasks`, description: "PM Agent broke down your project" });
      setAiBreakdownOpen(false);
      setAiForm({ title: "", description: "", project_id: "" });
      loadData();
    } catch (e: unknown) {
      toast({ title: "AI breakdown failed", description: e instanceof Error ? e.message : "", variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  };

  const byStatus = (status: TaskStatus) => tasks.filter((t) => t.status === status);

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
            <Button variant="outline" onClick={() => setAiBreakdownOpen(true)} className="border-slate-600 text-slate-300 gap-2 h-8 text-sm">
              <Bot className="h-4 w-4" /> AI Breakdown
            </Button>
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
                {STATUS_COLS.map((col) => <KanbanColumn key={col.key} col={col} tasks={byStatus(col.key)} />)}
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
                <div className="text-slate-400 text-center py-12">No tasks yet. Create one or use AI Breakdown.</div>
              ) : tasks.map((task) => (
                <Card key={task.id} className="border-slate-700/50 bg-slate-800/50 hover:border-slate-600 transition-colors cursor-pointer">
                  <CardContent className="flex items-center gap-4 p-4">
                    <div className={`h-2 w-2 rounded-full shrink-0 ${
                      task.status === "done" ? "bg-green-400" :
                      task.status === "in_progress" ? "bg-yellow-400" :
                      task.status === "failed" ? "bg-red-400" : "bg-slate-500"
                    }`} />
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
                        {task.status?.replace("_", " ")}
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

      {/* Create Task Dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="bg-slate-800 border-slate-700 text-white max-w-lg">
          <DialogHeader>
            <DialogTitle>Create Task</DialogTitle>
            <DialogDescription className="text-slate-400">Add a new task for your AI agents</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label className="text-slate-300">Title *</Label>
              <Input
                placeholder="Task title..."
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="border-slate-600 bg-slate-700/50 text-white placeholder:text-slate-500"
              />
            </div>
            <div className="space-y-2">
              <Label className="text-slate-300">Description</Label>
              <textarea
                placeholder="Describe what needs to be done..."
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                rows={3}
                className="w-full rounded-md border border-slate-600 bg-slate-700/50 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-primary/50 resize-none"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-slate-300">Project</Label>
                <Select value={form.project_id} onValueChange={(v) => setForm({ ...form, project_id: v })}>
                  <SelectTrigger className="border-slate-600 bg-slate-700/50 text-white">
                    <SelectValue placeholder="Select project" />
                  </SelectTrigger>
                  <SelectContent className="bg-slate-800 border-slate-700 text-white">
                    {projects.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label className="text-slate-300">Priority</Label>
                <Select value={form.priority} onValueChange={(v) => setForm({ ...form, priority: v })}>
                  <SelectTrigger className="border-slate-600 bg-slate-700/50 text-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-slate-800 border-slate-700 text-white">
                    <SelectItem value="low">Low</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                    <SelectItem value="critical">Critical</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label className="text-slate-300">Assign Agent</Label>
              <Select value={form.assigned_agent} onValueChange={(v) => setForm({ ...form, assigned_agent: v })}>
                <SelectTrigger className="border-slate-600 bg-slate-700/50 text-white">
                  <SelectValue placeholder="Auto-assign" />
                </SelectTrigger>
                <SelectContent className="bg-slate-800 border-slate-700 text-white">
                  <SelectItem value="">Auto-assign</SelectItem>
                  {AGENTS.map((a) => <SelectItem key={a} value={a} className="capitalize">{a} agent</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateOpen(false)} className="border-slate-600 text-slate-300">Cancel</Button>
            <Button onClick={handleCreate} disabled={submitting || !form.title}>
              {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Create Task
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* AI Breakdown Dialog */}
      <Dialog open={aiBreakdownOpen} onOpenChange={setAiBreakdownOpen}>
        <DialogContent className="bg-slate-800 border-slate-700 text-white max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><Bot className="h-5 w-5 text-primary" /> AI Task Breakdown</DialogTitle>
            <DialogDescription className="text-slate-400">Let the PM Agent break your project into subtasks automatically</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label className="text-slate-300">Project Feature / Epic *</Label>
              <Input
                placeholder="e.g. Build user authentication system"
                value={aiForm.title}
                onChange={(e) => setAiForm({ ...aiForm, title: e.target.value })}
                className="border-slate-600 bg-slate-700/50 text-white placeholder:text-slate-500"
              />
            </div>
            <div className="space-y-2">
              <Label className="text-slate-300">Additional Context</Label>
              <textarea
                placeholder="Tech stack, requirements, constraints..."
                value={aiForm.description}
                onChange={(e) => setAiForm({ ...aiForm, description: e.target.value })}
                rows={4}
                className="w-full rounded-md border border-slate-600 bg-slate-700/50 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-primary/50 resize-none"
              />
            </div>
            <div className="space-y-2">
              <Label className="text-slate-300">Project</Label>
              <Select value={aiForm.project_id} onValueChange={(v) => setAiForm({ ...aiForm, project_id: v })}>
                <SelectTrigger className="border-slate-600 bg-slate-700/50 text-white">
                  <SelectValue placeholder="Select project" />
                </SelectTrigger>
                <SelectContent className="bg-slate-800 border-slate-700 text-white">
                  {projects.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAiBreakdownOpen(false)} className="border-slate-600 text-slate-300">Cancel</Button>
            <Button onClick={handleAiBreakdown} disabled={submitting || !aiForm.title}>
              {submitting ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Breaking down...</> : <><Bot className="mr-2 h-4 w-4" /> Generate Tasks</>}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
