import type { Metadata } from "next";
import "./globals.css";
import { SuperAdminAuthProvider } from "@/contexts/SuperAdminAuthContext";
import { Toaster } from "@/components/ui/toaster";

export const metadata: Metadata = {
  title: "AI Employee OS — Super Admin",
  description: "Super Admin panel for AI Employee OS platform management",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body className="antialiased bg-slate-950 text-white">
        <SuperAdminAuthProvider>
          {children}
          <Toaster />
        </SuperAdminAuthProvider>
      </body>
    </html>
  );
}
