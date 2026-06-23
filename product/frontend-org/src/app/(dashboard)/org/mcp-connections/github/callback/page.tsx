"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { githubApi } from "@/lib/api-client";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { Loader2, CheckCircle2, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

function GitHubCallbackContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user } = useAuth();
  const { toast } = useToast();
  const [status, setStatus] = useState<"loading" | "success" | "error">("loading");
  const [message, setMessage] = useState("Connecting your GitHub account...");
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    const code = searchParams.get("code");
    const state = searchParams.get("state");
    const error = searchParams.get("error");

    if (error) {
      setStatus("error");
      setMessage("GitHub authorization was cancelled. Please try again.");
      return;
    }

    if (!code || !state) {
      setStatus("error");
      setMessage("Missing authorization from GitHub. Please try connecting again.");
      return;
    }

    if (user?.org_id && state !== user.org_id) {
      setStatus("error");
      setMessage("Organization mismatch. Please sign in to AI Employee OS with the correct company account.");
      return;
    }

    const connect = async () => {
      try {
        const installation = await githubApi.completeOAuth(code, state);
        setStatus("success");
        setMessage(`Successfully connected @${installation.github_account_login}`);
        toast({
          title: "GitHub connected",
          description: `Your company is now linked to @${installation.github_account_login}.`,
        });
        setTimeout(() => router.replace("/org/mcp-connections"), 2000);
      } catch (e: unknown) {
        setStatus("error");
        setMessage(e instanceof Error ? e.message : "Failed to connect GitHub account.");
        toast({
          title: "Connection failed",
          description: e instanceof Error ? e.message : "Could not connect GitHub.",
          variant: "destructive",
        });
      }
    };

    connect();
  }, [searchParams, user?.org_id, router, toast]);

  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4 text-center px-6">
      {status === "loading" && (
        <>
          <Loader2 className="h-10 w-10 animate-spin text-primary" />
          <p className="text-slate-300">{message}</p>
        </>
      )}
      {status === "success" && (
        <>
          <CheckCircle2 className="h-10 w-10 text-green-400" />
          <p className="text-white font-medium">{message}</p>
          <p className="text-sm text-slate-400">Redirecting to MCP Connections...</p>
        </>
      )}
      {status === "error" && (
        <>
          <XCircle className="h-10 w-10 text-red-400" />
          <p className="text-white font-medium">Connection failed</p>
          <p className="text-sm text-slate-400 max-w-md">{message}</p>
          <Button onClick={() => router.push("/org/mcp-connections")} className="mt-2">
            Back to MCP Connections
          </Button>
        </>
      )}
    </div>
  );
}

export default function GitHubCallbackPage() {
  return (
    <Suspense
      fallback={
        <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
          <Loader2 className="h-10 w-10 animate-spin text-primary" />
          <p className="text-slate-300">Loading...</p>
        </div>
      }
    >
      <GitHubCallbackContent />
    </Suspense>
  );
}
