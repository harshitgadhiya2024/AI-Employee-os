"use client";

import { useCallback, useEffect, useState } from "react";
import { Header } from "@/components/layout/Header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { githubApi, type AccessibleGitHubRepo, type GitHubInstallation } from "@/lib/api-client";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { CheckCircle2, ExternalLink, GitBranch, Loader2, Lock, Plug, Unplug } from "lucide-react";

function GitHubIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12z" />
    </svg>
  );
}

interface McpServerCardProps {
  name: string;
  description: string;
  icon: React.ReactNode;
  connected: boolean;
  connectedAs?: string;
  accountType?: string;
  connectedAt?: string;
  canManage: boolean;
  loading: boolean;
  onConnect: () => void;
  onDisconnect: () => void;
  repos?: AccessibleGitHubRepo[];
  reposLoading?: boolean;
}

function McpServerCard({
  name,
  description,
  icon,
  connected,
  connectedAs,
  accountType,
  connectedAt,
  canManage,
  loading,
  onConnect,
  onDisconnect,
  repos = [],
  reposLoading = false,
}: McpServerCardProps) {
  return (
    <Card className="border-slate-700/50 bg-slate-800/50 h-full flex flex-col">
      <CardHeader className="pb-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-slate-900/80 border border-slate-700/50">
              {icon}
            </div>
            <div className="min-w-0">
              <CardTitle className="text-white text-lg">{name}</CardTitle>
              <CardDescription className="text-slate-400 mt-0.5 line-clamp-2">{description}</CardDescription>
            </div>
          </div>
          <Badge
            variant="outline"
            className={
              connected
                ? "border-green-500/40 text-green-400 bg-green-500/10 shrink-0"
                : "border-slate-600 text-slate-400 shrink-0"
            }
          >
            {connected ? "Connected" : "Not connected"}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="flex-1 flex flex-col space-y-4">
        {connected && connectedAs ? (
          <div className="rounded-lg border border-slate-700/50 bg-slate-900/50 px-4 py-3 space-y-2">
            <div className="flex items-center gap-2 text-green-400 text-sm">
              <CheckCircle2 className="h-4 w-4" />
              <span>Linked to <strong className="text-white">{connectedAs}</strong></span>
            </div>
            <div className="flex flex-wrap gap-3 text-xs text-slate-400">
              {accountType && <span>Account type: {accountType}</span>}
              {connectedAt && (
                <span>Connected {new Date(connectedAt).toLocaleDateString()}</span>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-2">
            <p className="text-sm text-slate-400">
              Sign in with <strong className="text-slate-300">your company&apos;s GitHub account</strong> or
              organization. Each company on AI Employee OS connects their own GitHub — your repos stay
              isolated from other companies.
            </p>
            <ul className="text-xs text-slate-500 space-y-1 list-disc list-inside">
              <li>Use your company GitHub org admin account for best access</li>
              <li>You&apos;ll authorize AI Employee OS to access your repositories</li>
              <li>Other companies connect their own separate GitHub accounts</li>
            </ul>
          </div>
        )}

        {connected && (
          <div className="space-y-2">
            <p className="text-sm font-medium text-slate-300">
              Accessible repositories
              {!reposLoading && repos.length > 0 && (
                <span className="text-slate-500 font-normal ml-1">({repos.length})</span>
              )}
            </p>
            {reposLoading ? (
              <div className="flex items-center gap-2 text-sm text-slate-400 py-2">
                <Loader2 className="h-4 w-4 animate-spin" />
                Loading repositories...
              </div>
            ) : repos.length === 0 ? (
              <p className="text-sm text-slate-500">
                No repositories accessible yet. During GitHub install, grant access to the repos
                your agents should use (or choose &quot;All repositories&quot;).
              </p>
            ) : (
              <div className="max-h-48 overflow-y-auto rounded-lg border border-slate-700/50 divide-y divide-slate-700/50">
                {repos.map((repo) => (
                  <a
                    key={repo.id}
                    href={repo.html_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between gap-3 px-3 py-2.5 hover:bg-slate-900/60 transition-colors group"
                  >
                    <div className="min-w-0">
                      <p className="text-sm text-white truncate group-hover:text-primary transition-colors">
                        {repo.full_name}
                      </p>
                      {repo.description && (
                        <p className="text-xs text-slate-500 truncate">{repo.description}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {repo.private && (
                        <Lock className="h-3.5 w-3.5 text-slate-500" aria-label="Private" />
                      )}
                      <Badge variant="outline" className="text-[10px] border-slate-600 text-slate-400 gap-1">
                        <GitBranch className="h-3 w-3" />
                        {repo.default_branch}
                      </Badge>
                    </div>
                  </a>
                ))}
              </div>
            )}
            <p className="text-xs text-slate-500">
              Repos your connected GitHub account can access (personal, org, and collaborator repos).
            </p>
          </div>
        )}

        <Separator className="bg-slate-700/50" />

        <div className="mt-auto flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-slate-500">
            {!canManage
              ? "Ask an org admin to connect this integration."
              : connected
                ? "Disconnecting will remove GitHub access for all agents."
                : "GitHub authorization opens in a new tab."}
          </p>
          {canManage && (
            connected ? (
              <Button
                variant="outline"
                onClick={onDisconnect}
                disabled={loading}
                className="border-red-500/40 text-red-400 hover:bg-red-500/10 hover:text-red-300 gap-2 shrink-0 w-full sm:w-auto"
              >
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Unplug className="h-4 w-4" />}
                Disconnect
              </Button>
            ) : (
              <Button onClick={onConnect} disabled={loading} className="gap-2 shrink-0 w-full sm:w-auto">
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plug className="h-4 w-4" />}
                Connect your GitHub
                <ExternalLink className="h-3.5 w-3.5 opacity-70" />
              </Button>
            )
          )}
        </div>
      </CardContent>
    </Card>
  );
}

export default function McpConnectionsPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [installation, setInstallation] = useState<GitHubInstallation | null>(null);
  const [repos, setRepos] = useState<AccessibleGitHubRepo[]>([]);
  const [reposLoading, setReposLoading] = useState(false);

  const canManage = user?.role === "admin" || user?.role === "owner";

  const loadRepos = useCallback(async () => {
    setReposLoading(true);
    try {
      const data = await githubApi.accessibleRepos();
      setRepos(data);
    } catch {
      setRepos([]);
    } finally {
      setReposLoading(false);
    }
  }, []);

  const loadStatus = useCallback(async () => {
    setLoading(true);
    try {
      const status = await githubApi.status();
      const inst = status.connected ? status.installation ?? null : null;
      setInstallation(inst);
      if (inst) {
        await loadRepos();
      } else {
        setRepos([]);
      }
    } catch {
      toast({ title: "Failed to load connections", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  }, [toast, loadRepos]);

  useEffect(() => {
    loadStatus();
  }, [loadStatus]);

  const handleConnect = async () => {
    setActionLoading(true);
    try {
      const { url } = await githubApi.connectUrl();
      window.open(url, "_blank", "noopener,noreferrer");
    } catch (e: unknown) {
      toast({
        title: "Could not start GitHub connection",
        description: e instanceof Error ? e.message : "GitHub OAuth may not be configured yet.",
        variant: "destructive",
      });
    } finally {
      setActionLoading(false);
    }
  };

  const handleDisconnect = async () => {
    setActionLoading(true);
    try {
      await githubApi.disconnect();
      setInstallation(null);
      setRepos([]);
      toast({ title: "GitHub disconnected", description: "Your organization is no longer linked to GitHub." });
    } catch (e: unknown) {
      toast({
        title: "Disconnect failed",
        description: e instanceof Error ? e.message : "Could not disconnect GitHub.",
        variant: "destructive",
      });
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full">
      <Header
        title="MCP Connections"
        description="Connect external tools as MCP servers for your AI agents"
      />

      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        {loading ? (
          <div className="flex items-center justify-center py-16 text-slate-400 gap-2">
            <Loader2 className="h-5 w-5 animate-spin" />
            Loading connections...
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full">
            <McpServerCard
              name="GitHub MCP"
              description="Branches, commits, pull requests, and code review"
              icon={<GitHubIcon className="h-6 w-6 text-white" />}
              connected={!!installation}
              connectedAs={installation?.github_account_login}
              accountType={installation?.github_account_type}
              connectedAt={installation?.created_at}
              canManage={canManage}
              loading={actionLoading}
              onConnect={handleConnect}
              onDisconnect={handleDisconnect}
              repos={repos}
              reposLoading={reposLoading}
            />

            {/* Placeholder for upcoming MCP integrations */}
            <Card className="border-slate-700/50 bg-slate-800/30 border-dashed h-full flex flex-col opacity-60">
              <CardHeader className="pb-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-slate-900/50 border border-slate-700/30">
                      <Plug className="h-6 w-6 text-slate-500" />
                    </div>
                    <div>
                      <CardTitle className="text-slate-400 text-lg">More MCP Servers</CardTitle>
                      <CardDescription className="text-slate-500 mt-0.5">
                        Slack, Jira, Linear &amp; more
                      </CardDescription>
                    </div>
                  </div>
                  <Badge variant="outline" className="border-slate-600 text-slate-500 shrink-0">
                    Coming soon
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="flex-1 flex flex-col justify-center">
                <p className="text-sm text-slate-500 text-center py-8">
                  Additional integrations will appear here as 2-column cards.
                </p>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}
