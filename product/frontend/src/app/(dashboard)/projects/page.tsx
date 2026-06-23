"use client";

import { useCallback, useEffect, useState } from "react";
import { Header } from "@/components/layout/Header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { githubApi, taskApi, type AccessibleGitHubRepo } from "@/lib/api-client";
import { useToast } from "@/hooks/use-toast";
import {
  FolderKanban, Plus, ListTodo, Clock, Loader2, ChevronRight,
  GitBranch, Activity, AlertCircle, ExternalLink, Plug, Trash2,
} from "lucide-react";
import Link from "next/link";

interface Project {
  id: string;
  name: string;
  description?: string;
  github_repo_url?: string;
  github_repo_full_name?: string;
  default_branch?: string;
  setup_status?: string;
  task_count?: number;
  running_task_count?: number;
  created_at?: string;
}

const SETUP_STATUS: Record<string, { label: string; variant: "success" | "secondary" | "outline" | "destructive" }> = {
  ready: { label: "Ready", variant: "success" },
  cloning: { label: "Cloning", variant: "secondary" },
  pending: { label: "Pending", variant: "secondary" },
  failed: { label: "Setup failed", variant: "destructive" },
};

const EMPTY_FORM = {
  name: "",
  description: "",
  github_repo_full_name: "",
  github_repo_url: "",
  default_branch: "main",
};

export default function ProjectsPage() {
  const { toast } = useToast();
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Project | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);

  const [githubConnected, setGithubConnected] = useState<boolean | null>(null);
  const [repos, setRepos] = useState<AccessibleGitHubRepo[]>([]);
  const [reposLoading, setReposLoading] = useState(false);
  const [repoSearch, setRepoSearch] = useState("");

  const loadProjects = async () => {
    try {
      const data = await taskApi.projects();
      setProjects(Array.isArray(data) ? data : []);
    } catch {
      toast({ title: "Failed to load projects", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const loadGithubRepos = useCallback(async () => {
    setReposLoading(true);
    try {
      const status = await githubApi.status();
      setGithubConnected(status.connected);
      if (!status.connected) {
        setRepos([]);
        return;
      }
      const data = await githubApi.accessibleRepos();
      setRepos(Array.isArray(data) ? data : []);
    } catch {
      setGithubConnected(false);
      setRepos([]);
    } finally {
      setReposLoading(false);
    }
  }, []);

  useEffect(() => { loadProjects(); }, []);

  useEffect(() => {
    if (createOpen) {
      setForm(EMPTY_FORM);
      setRepoSearch("");
      loadGithubRepos();
    }
  }, [createOpen, loadGithubRepos]);

  const handleRepoSelect = (fullName: string) => {
    const repo = repos.find((r) => r.full_name === fullName);
    if (!repo) return;
    const repoName = fullName.split("/").pop() || fullName;
    setForm((prev) => ({
      ...prev,
      github_repo_full_name: repo.full_name,
      github_repo_url: repo.html_url,
      default_branch: repo.default_branch || "main",
      name: prev.name || repoName.replace(/[-_]/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
      description: prev.description || repo.description || "",
    }));
  };

  const filteredRepos = repos.filter((r) =>
    r.full_name.toLowerCase().includes(repoSearch.toLowerCase()) ||
    (r.description || "").toLowerCase().includes(repoSearch.toLowerCase())
  );

  const handleCreate = async () => {
    if (!form.name || !form.github_repo_full_name) return;
    setSubmitting(true);
    try {
      const created = await taskApi.createProject({
        name: form.name,
        description: form.description || undefined,
        github_repo_url: form.github_repo_url,
        github_repo_full_name: form.github_repo_full_name,
        default_branch: form.default_branch,
      });
      const setupOk = created?.setup_status === "ready";
      toast({
        title: setupOk ? "Project created" : "Project created with setup issues",
        description: setupOk
          ? created?.setup_message || `${form.name} — repository cloned and ready`
          : `${form.name} was saved but repo setup may need attention`,
        variant: setupOk ? "default" : "destructive",
      });
      setCreateOpen(false);
      setForm(EMPTY_FORM);
      loadProjects();
    } catch (e: unknown) {
      toast({
        title: "Failed to create project",
        description: e instanceof Error ? e.message : "Something went wrong",
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await taskApi.deleteProject(deleteTarget.id);
      toast({ title: "Project deleted", description: deleteTarget.name });
      setDeleteTarget(null);
      loadProjects();
    } catch (e: unknown) {
      toast({
        title: "Failed to delete project",
        description: e instanceof Error ? e.message : "Something went wrong",
        variant: "destructive",
      });
    } finally {
      setDeleting(false);
    }
  };

  const readyCount = projects.filter((p) => p.setup_status === "ready").length;
  const runningTotal = projects.reduce((sum, p) => sum + (p.running_task_count ?? 0), 0);

  return (
    <div className="flex flex-col h-full">
      <Header title="Projects" description="Connect GitHub repos and manage AI agent workspaces" />

      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3 flex-wrap">
            <Badge variant="secondary">{projects.length} projects</Badge>
            <Badge variant="outline" className="border-green-500/40 text-green-400">
              {readyCount} workspace{readyCount !== 1 ? "s" : ""} ready
            </Badge>
            {runningTotal > 0 && (
              <Badge variant="outline" className="border-blue-500/40 text-blue-400 gap-1">
                <Activity className="h-3 w-3" />
                {runningTotal} task{runningTotal !== 1 ? "s" : ""} running
              </Badge>
            )}
          </div>
          <Button onClick={() => setCreateOpen(true)} className="gap-2">
            <Plus className="h-4 w-4" /> New Project
          </Button>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20 text-slate-400">
            <Loader2 className="h-6 w-6 animate-spin mr-2" /> Loading projects...
          </div>
        ) : projects.length === 0 ? (
          <Card className="border-slate-700/50 bg-slate-800/50">
            <CardContent className="flex flex-col items-center gap-4 py-16">
              <FolderKanban className="h-12 w-12 text-slate-600" />
              <p className="text-slate-400 text-center max-w-md">
                No projects yet. Connect a GitHub repository to create your first AI workspace.
              </p>
              <Button onClick={() => setCreateOpen(true)} className="gap-2">
                <Plus className="h-4 w-4" /> Create your first project
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {projects.map((project) => {
              const setup = SETUP_STATUS[project.setup_status || "pending"] || SETUP_STATUS.pending;
              const running = project.running_task_count ?? 0;
              return (
                <Card
                  key={project.id}
                  className="border-slate-700/50 bg-slate-800/50 hover:border-primary/50 hover:bg-slate-800 transition-all group h-full relative"
                >
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between gap-2">
                      <Link href={`/tasks?project=${project.id}`} className="flex items-center gap-3 min-w-0 flex-1">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/20">
                          <FolderKanban className="h-5 w-5 text-primary" />
                        </div>
                        <div className="min-w-0">
                          <CardTitle className="text-white text-base truncate group-hover:text-primary transition-colors">
                            {project.name}
                          </CardTitle>
                          {project.created_at && (
                            <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                              <Clock className="h-3 w-3" /> {new Date(project.created_at).toLocaleDateString()}
                            </p>
                          )}
                        </div>
                      </Link>
                      <div className="flex items-center gap-1 shrink-0">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-slate-500 hover:text-red-400 hover:bg-red-500/10 opacity-0 group-hover:opacity-100 transition-opacity"
                          onClick={() => setDeleteTarget(project)}
                          aria-label={`Delete ${project.name}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                        <Badge variant={setup.variant} className="text-xs">
                          {setup.label}
                        </Badge>
                      </div>
                    </div>
                  </CardHeader>
                  <Link href={`/tasks?project=${project.id}`} className="block">
                    <CardContent className="space-y-3 cursor-pointer">
                      {project.github_repo_full_name && (
                        <div className="flex items-center gap-1.5 text-xs text-slate-400">
                          <GitBranch className="h-3 w-3 shrink-0" />
                          <span className="truncate">{project.github_repo_full_name}</span>
                          {project.github_repo_url && (
                            <span
                              role="button"
                              tabIndex={0}
                              className="shrink-0 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                              onClick={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                window.open(project.github_repo_url, "_blank");
                              }}
                              onKeyDown={(e) => {
                                if (e.key === "Enter" || e.key === " ") {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  window.open(project.github_repo_url, "_blank");
                                }
                              }}
                            >
                              <ExternalLink className="h-3 w-3" />
                            </span>
                          )}
                        </div>
                      )}
                      {project.description && (
                        <p className="text-sm text-slate-400 line-clamp-2">{project.description}</p>
                      )}
                      <div className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-3 text-slate-500">
                          <span className="flex items-center gap-1">
                            <ListTodo className="h-3 w-3" />
                            {project.task_count ?? 0} tasks
                          </span>
                          {running > 0 && (
                            <span className="flex items-center gap-1 text-blue-400">
                              <Activity className="h-3 w-3" />
                              {running} running
                            </span>
                          )}
                        </div>
                        <ChevronRight className="h-4 w-4 text-slate-600 group-hover:text-primary transition-colors" />
                      </div>
                    </CardContent>
                  </Link>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="bg-slate-800 border-slate-700 text-white w-[70vw] max-w-[70vw] sm:max-w-[70vw]">
          <DialogHeader>
            <DialogTitle>New Project</DialogTitle>
            <DialogDescription className="text-slate-400">
              Pick a GitHub repo from your connected account. We&apos;ll clone it and set up the workspace automatically.
            </DialogDescription>
          </DialogHeader>

          {githubConnected === false ? (
            <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-4 space-y-3">
              <div className="flex items-start gap-3">
                <AlertCircle className="h-5 w-5 text-amber-400 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="text-sm text-amber-200 font-medium">GitHub not connected</p>
                  <p className="text-xs text-amber-200/70">
                    Connect your company GitHub account first to list repositories.
                  </p>
                </div>
              </div>
              <Button asChild variant="outline" className="w-full border-amber-500/40 text-amber-200 gap-2">
                <Link href="/org/mcp-connections">
                  <Plug className="h-4 w-4" /> Go to MCP Connections
                </Link>
              </Button>
            </div>
          ) : (
            <div className="space-y-4 py-2">
              <div className="space-y-2">
                <Label className="text-slate-300">GitHub Repository *</Label>
                {reposLoading ? (
                  <div className="flex items-center gap-2 text-sm text-slate-400 py-2">
                    <Loader2 className="h-4 w-4 animate-spin" /> Loading repositories...
                  </div>
                ) : repos.length === 0 ? (
                  <p className="text-sm text-slate-500 py-2">No repositories found on your connected account.</p>
                ) : (
                  <Select
                    value={form.github_repo_full_name}
                    onValueChange={handleRepoSelect}
                    onOpenChange={(open) => { if (!open) setRepoSearch(""); }}
                  >
                    <SelectTrigger className="border-slate-600 bg-slate-700/50 text-white h-11">
                      <SelectValue placeholder="Select a repository">
                        {form.github_repo_full_name ? (
                          <span className="flex items-center gap-2 truncate">
                            <GitBranch className="h-4 w-4 shrink-0 text-slate-400" />
                            <span className="truncate">{form.github_repo_full_name}</span>
                          </span>
                        ) : null}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent
                      position="popper"
                      sideOffset={4}
                      className="bg-slate-800 border-slate-700 text-white p-0 [&_[data-radix-select-viewport]]:p-0 w-[var(--radix-select-trigger-width)] min-w-[var(--radix-select-trigger-width)] max-w-[var(--radix-select-trigger-width)]"
                    >
                      <div
                        className="sticky top-0 z-10 border-b border-slate-700 bg-slate-800 p-2"
                        onPointerDown={(e) => e.preventDefault()}
                        onKeyDown={(e) => e.stopPropagation()}
                      >
                        <Input
                          placeholder="Search repositories..."
                          value={repoSearch}
                          onChange={(e) => setRepoSearch(e.target.value)}
                          className="border-slate-600 bg-slate-700/50 text-white placeholder:text-slate-500 h-9"
                          autoFocus
                        />
                      </div>
                      <div className="max-h-64 overflow-y-auto p-1">
                        {filteredRepos.length === 0 ? (
                          <p className="px-3 py-6 text-sm text-slate-500 text-center">No repositories found</p>
                        ) : (
                          filteredRepos.map((repo) => (
                            <SelectItem key={repo.id} value={repo.full_name}>
                              <span className="flex items-center gap-2">
                                <GitBranch className="h-3 w-3 text-slate-400 shrink-0" />
                                <span className="truncate">{repo.full_name}</span>
                                {repo.private && (
                                  <span className="text-[10px] text-slate-500 shrink-0">(private)</span>
                                )}
                              </span>
                            </SelectItem>
                          ))
                        )}
                      </div>
                    </SelectContent>
                  </Select>
                )}
              </div>

              <div className="space-y-2">
                <Label className="text-slate-300">Project Name *</Label>
                <Input
                  placeholder="e.g. E-commerce Platform v2"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="border-slate-600 bg-slate-700/50 text-white placeholder:text-slate-500"
                />
              </div>

              <div className="space-y-2">
                <Label className="text-slate-300">Description</Label>
                <textarea
                  placeholder="What is this project about?"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  rows={3}
                  className="w-full rounded-md border border-slate-600 bg-slate-700/50 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-primary/50 resize-none"
                />
              </div>

              {form.github_repo_full_name && (
                <div className="rounded-lg border border-slate-700/50 bg-slate-900/40 px-3 py-2 text-xs text-slate-400">
                  Branch: <span className="text-slate-300">{form.default_branch}</span>
                  {" · "}
                  On create, the repo will be cloned into your workspace automatically.
                </div>
              )}
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateOpen(false)} className="border-slate-600 text-slate-300">
              Cancel
            </Button>
            <Button
              onClick={handleCreate}
              disabled={submitting || !form.name || !form.github_repo_full_name || githubConnected !== true}
            >
              {submitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Cloning & setting up...
                </>
              ) : (
                "Create Project"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!deleteTarget} onOpenChange={(open) => { if (!open) setDeleteTarget(null); }}>
        <DialogContent className="bg-slate-800 border-slate-700 text-white max-w-md">
          <DialogHeader>
            <DialogTitle>Delete project</DialogTitle>
            <DialogDescription className="text-slate-400">
              Are you sure you want to delete <span className="text-white font-medium">{deleteTarget?.name}</span>?
              This removes the project from your workspace. Tasks linked to this project will no longer appear here.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDeleteTarget(null)}
              className="border-slate-600 text-slate-300"
              disabled={deleting}
            >
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDelete} disabled={deleting}>
              {deleting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Deleting...
                </>
              ) : (
                "Delete Project"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
