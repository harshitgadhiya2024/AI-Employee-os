"use client";

import { useState } from "react";
import { Header } from "@/components/layout/Header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiFetch } from "@/lib/api-client";
import { useToast } from "@/hooks/use-toast";
import { Shield, Search, AlertTriangle, CheckCircle2, Loader2, Code2 } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const SECURITY_URL = process.env.NEXT_PUBLIC_SECURITY_URL || "http://localhost:8016";

interface Finding { severity: string; rule: string; message: string; line?: number; file?: string; }
interface ScanResult {
  passed: boolean;
  risk_score: number;
  findings: Finding[];
  summary: string;
}

const SEVERITY_COLORS: Record<string, string> = {
  critical: "destructive", high: "warning", medium: "secondary", low: "outline", info: "outline",
};

export default function SecurityPage() {
  const { toast } = useToast();
  const [code, setCode] = useState("");
  const [repoPath, setRepoPath] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ScanResult | null>(null);

  const runSast = async () => {
    if (!code) return;
    setLoading(true);
    setResult(null);
    try {
      const data = await apiFetch<ScanResult>(SECURITY_URL, "/security/sast", {
        method: "POST",
        body: JSON.stringify({ code, language: "python" }),
      });
      setResult(data);
    } catch (e: unknown) {
      toast({ title: "SAST scan failed", description: e instanceof Error ? e.message : "", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const runSecretScan = async () => {
    if (!repoPath && !code) return;
    setLoading(true);
    setResult(null);
    try {
      const data = await apiFetch<ScanResult>(SECURITY_URL, "/security/secret-scan", {
        method: "POST",
        body: JSON.stringify({ content: code || repoPath }),
      });
      setResult(data);
    } catch (e: unknown) {
      toast({ title: "Secret scan failed", description: e instanceof Error ? e.message : "", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full">
      <Header title="Security" description="SAST scanning, secret detection, and vulnerability assessment" />

      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        <Tabs defaultValue="sast">
          <TabsList className="bg-slate-800/50 border border-slate-700/50">
            <TabsTrigger value="sast" className="gap-2"><Code2 className="h-4 w-4" /> SAST Scan</TabsTrigger>
            <TabsTrigger value="secrets" className="gap-2"><Search className="h-4 w-4" /> Secret Scan</TabsTrigger>
          </TabsList>

          <TabsContent value="sast" className="mt-4 space-y-4">
            <Card className="border-slate-700/50 bg-slate-800/50">
              <CardHeader>
                <CardTitle className="text-white text-base flex items-center gap-2">
                  <Shield className="h-4 w-4 text-primary" /> Static Analysis (SAST)
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label className="text-slate-300">Code to scan</Label>
                  <textarea
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    placeholder="Paste your code here..."
                    rows={10}
                    className="w-full rounded-md border border-slate-600 bg-slate-900/50 px-3 py-2 text-sm text-green-300 placeholder:text-slate-600 font-mono focus:outline-none focus:ring-2 focus:ring-primary/50 resize-y"
                  />
                </div>
                <Button onClick={runSast} disabled={loading || !code} className="gap-2">
                  {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Shield className="h-4 w-4" />}
                  {loading ? "Scanning..." : "Run SAST Scan"}
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="secrets" className="mt-4 space-y-4">
            <Card className="border-slate-700/50 bg-slate-800/50">
              <CardHeader>
                <CardTitle className="text-white text-base flex items-center gap-2">
                  <Search className="h-4 w-4 text-primary" /> Secret Detection
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label className="text-slate-300">Content to scan for secrets</Label>
                  <textarea
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    placeholder="Paste code, config files, or any text to scan for secrets..."
                    rows={10}
                    className="w-full rounded-md border border-slate-600 bg-slate-900/50 px-3 py-2 text-sm text-green-300 placeholder:text-slate-600 font-mono focus:outline-none focus:ring-2 focus:ring-primary/50 resize-y"
                  />
                </div>
                <Button onClick={runSecretScan} disabled={loading || !code} className="gap-2">
                  {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
                  {loading ? "Scanning..." : "Scan for Secrets"}
                </Button>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Results */}
        {result && (
          <Card className="border-slate-700/50 bg-slate-800/50">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-white text-base flex items-center gap-2">
                {result.passed ? (
                  <CheckCircle2 className="h-5 w-5 text-green-400" />
                ) : (
                  <AlertTriangle className="h-5 w-5 text-red-400" />
                )}
                Scan Results
              </CardTitle>
              <div className="flex items-center gap-3">
                <Badge variant={result.passed ? "success" : "destructive"}>
                  {result.passed ? "Passed" : "Failed"}
                </Badge>
                <Badge variant="secondary">Risk Score: {result.risk_score}/10</Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-slate-300">{result.summary}</p>
              {result.findings?.length > 0 && (
                <div className="space-y-2">
                  <p className="text-sm font-medium text-slate-300">{result.findings.length} Finding(s):</p>
                  {result.findings.map((f, i) => (
                    <div key={i} className="rounded-lg border border-slate-700/50 bg-slate-900/50 p-3 space-y-1">
                      <div className="flex items-center justify-between">
                        <p className="text-sm font-medium text-white">{f.rule}</p>
                        <Badge variant={SEVERITY_COLORS[f.severity?.toLowerCase()] as "destructive"} className="capitalize text-xs">
                          {f.severity}
                        </Badge>
                      </div>
                      <p className="text-xs text-slate-400">{f.message}</p>
                      {(f.file || f.line) && (
                        <p className="text-xs text-slate-600 font-mono">{f.file}:{f.line}</p>
                      )}
                    </div>
                  ))}
                </div>
              )}
              {result.findings?.length === 0 && (
                <p className="text-sm text-green-400 flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4" /> No issues found
                </p>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
