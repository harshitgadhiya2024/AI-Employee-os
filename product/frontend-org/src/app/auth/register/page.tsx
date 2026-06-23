"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Bot, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { authApi } from "@/lib/api-client";
import { setSession } from "@/lib/auth";
import { useAuth } from "@/contexts/AuthContext";

const schema = z.object({
  org_name: z.string().min(2, "Organization name must be at least 2 characters"),
  full_name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Invalid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});
type FormData = z.infer<typeof schema>;

function toSlug(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 50) || "org";
}

export default function RegisterPage() {
  const router = useRouter();
  const { refresh } = useAuth();
  const [error, setError] = useState<string | null>(null);

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  const onSubmit = async (data: FormData) => {
    setError(null);
    try {
      const org_slug = toSlug(data.org_name);
      const res = await authApi.register(data.full_name, data.email, data.password, data.org_name, org_slug);
      setSession(res.access_token, {
        id: res.user.id,
        email: res.user.email,
        name: res.user.name || data.full_name,
        role: res.user.role as any,
        org_id: res.user.org_id,
        org_name: res.user.org_name,
      });
      refresh();
      router.push("/dashboard");
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Registration failed. Please try again.");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-4">
      <div className="w-full max-w-md space-y-6">
        <div className="flex flex-col items-center gap-2">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary">
            <Bot className="h-7 w-7 text-primary-foreground" />
          </div>
          <h1 className="text-2xl font-bold text-white">AI Employee OS</h1>
          <p className="text-sm text-slate-400">Create your organization workspace</p>
        </div>

        <Card className="border-slate-700 bg-slate-800/50 backdrop-blur">
          <CardHeader>
            <CardTitle className="text-white">Create account</CardTitle>
            <CardDescription className="text-slate-400">Set up your organization and get started</CardDescription>
          </CardHeader>
          <form onSubmit={handleSubmit(onSubmit)}>
            <CardContent className="space-y-4">
              {error && (
                <div className="rounded-md bg-red-500/10 border border-red-500/20 px-4 py-3 text-sm text-red-400">{error}</div>
              )}
              <div className="space-y-2">
                <Label htmlFor="org_name" className="text-slate-300">Organization Name</Label>
                <Input
                  id="org_name"
                  placeholder="Acme Corp"
                  className="border-slate-600 bg-slate-700/50 text-white placeholder:text-slate-500"
                  {...register("org_name")}
                />
                {errors.org_name && <p className="text-xs text-red-400">{errors.org_name.message}</p>}
              </div>
              <div className="space-y-2">
                <Label htmlFor="full_name" className="text-slate-300">Your Name</Label>
                <Input
                  id="full_name"
                  placeholder="John Doe"
                  className="border-slate-600 bg-slate-700/50 text-white placeholder:text-slate-500"
                  {...register("full_name")}
                />
                {errors.full_name && <p className="text-xs text-red-400">{errors.full_name.message}</p>}
              </div>
              <div className="space-y-2">
                <Label htmlFor="email" className="text-slate-300">Email</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="you@company.com"
                  className="border-slate-600 bg-slate-700/50 text-white placeholder:text-slate-500"
                  {...register("email")}
                />
                {errors.email && <p className="text-xs text-red-400">{errors.email.message}</p>}
              </div>
              <div className="space-y-2">
                <Label htmlFor="password" className="text-slate-300">Password</Label>
                <Input
                  id="password"
                  type="password"
                  placeholder="Min 8 characters"
                  className="border-slate-600 bg-slate-700/50 text-white placeholder:text-slate-500"
                  {...register("password")}
                />
                {errors.password && <p className="text-xs text-red-400">{errors.password.message}</p>}
              </div>
            </CardContent>
            <CardFooter className="flex flex-col gap-3">
              <Button type="submit" className="w-full" disabled={isSubmitting}>
                {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Create Organization
              </Button>
              <p className="text-sm text-slate-400">
                Already have an account?{" "}
                <Link href="/auth/login" className="text-primary hover:underline">Sign in</Link>
              </p>
            </CardFooter>
          </form>
        </Card>
      </div>
    </div>
  );
}
