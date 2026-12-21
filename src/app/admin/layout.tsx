import type { ReactNode } from "react";
import { AdminNavbar } from "@/features/admin/components/AdminNavbar";
import { Toaster } from "sonner";
import { cormorant, instrumentSans } from "@/features/landing/fonts";
import "@/features/admin/admin.css";

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <div className={`adm ${instrumentSans.variable} ${cormorant.variable} flex flex-1 flex-col`}>
      <AdminNavbar />
      {children}
      <Toaster position="top-right" richColors closeButton />
    </div>
  );
}
