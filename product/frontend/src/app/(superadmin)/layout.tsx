import { SuperAdminAuthProvider } from "@/contexts/SuperAdminAuthContext";
import { SuperAdminSidebar } from "@/components/superadmin/Sidebar";
import { Toaster } from "@/components/ui/toaster";

export default function SuperAdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <SuperAdminAuthProvider>
      <div className="flex h-screen overflow-hidden bg-slate-950">
        <SuperAdminSidebar />
        <main className="flex-1 overflow-y-auto">
          {children}
        </main>
      </div>
      <Toaster />
    </SuperAdminAuthProvider>
  );
}
