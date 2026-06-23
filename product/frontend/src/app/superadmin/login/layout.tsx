import { SuperAdminAuthProvider } from "@/contexts/SuperAdminAuthContext";

export default function SuperAdminLoginLayout({ children }: { children: React.ReactNode }) {
  return <SuperAdminAuthProvider>{children}</SuperAdminAuthProvider>;
}
