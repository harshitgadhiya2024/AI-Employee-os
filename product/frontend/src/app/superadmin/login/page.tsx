"use client";

import { Suspense, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useRouter, useSearchParams } from "next/navigation";
import { ShieldCheck, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { saApi } from "@/lib/superadmin-api";
import { setSASession } from "@/lib/superadmin-auth";
import { useSAAuth } from "@/contexts/SuperAdminAuthContext";

const schema = z.object({
  email: z.string().email("Invalid email"),
  password: z.string().min(1, "Password required"),
});
type FormData = z.infer<typeof schema>;

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { refresh } = useSAAuth();
  const [error, setError] = useState<string | null>(null);

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  const onSubmit = async (data: FormData) => {
    setError(null);
    try {
      const res = await saApi.login(data.email, data.password);
      setSASession(res.access_token, res.admin);
      refresh();
      const redirect = searchParams.get("redirect") || "/superadmin/dashboard";
      router.push(redirect);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Invalid credentials");
    }
  };

  return (
    <Card className="border-violet-500/30 bg-slate-800/60 backdrop-blur shadow-2xl shadow-violet-900/20">
      <CardHeader>
        <CardTitle className="text-white">Super Admin Sign In</CardTitle>
        <CardDescription className="text-slate-400">Platform owner access only</CardDescription>
      </CardHeader>
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <CardContent className="space-y-4">
          {error && (
            <div className="rounded-md bg-red-500/10 border border-red-500/30 px-4 py-3 text-sm text-red-400">{error}</div>
          )}
          <div className="space-y-2">
            <Label htmlFor="email" className="text-slate-300">Email</Label>
            <Input
              id="email"
              type="email"
              placeholder="admin@platform.com"
              className="border-slate-600 bg-slate-700/50 text-white placeholder:text-slate-500 focus:border-violet-500"
              {...register("email")}
            />
            {errors.email && <p className="text-xs text-red-400">{errors.email.message}</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="password" className="text-slate-300">Password</Label>
            <Input
              id="password"
              type="password"
              placeholder="••••••••"
              className="border-slate-600 bg-slate-700/50 text-white placeholder:text-slate-500 focus:border-violet-500"
              {...register("password")}
            />
            {errors.password && <p className="text-xs text-red-400">{errors.password.message}</p>}
          </div>
        </CardContent>
        <CardFooter>
          <Button
            type="submit"
            className="w-full bg-violet-600 hover:bg-violet-500 text-white"
            disabled={isSubmitting}
          >
            {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Sign in to Super Admin
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}

export default function SuperAdminLoginPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-950 via-violet-950/30 to-slate-950 p-4">
      <div className="w-full max-w-md space-y-6">
        <div className="flex flex-col items-center gap-2">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-600 shadow-lg shadow-violet-600/30">
            <ShieldCheck className="h-8 w-8 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-white">AI Employee OS</h1>
          <p className="text-sm text-violet-400 font-medium tracking-wider uppercase">Super Admin Panel</p>
        </div>
        <Suspense fallback={<div className="text-slate-400 text-center py-4">Loading...</div>}>
          <LoginForm />
        </Suspense>
        <p className="text-center text-xs text-slate-600">
          This panel is restricted to platform administrators only.
        </p>
      </div>
    </div>
  );
}
