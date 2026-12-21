"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV_LINKS = [
  { href: "/admin", label: "Inicio", exact: true },
  { href: "/admin/events", label: "Invitaciones", exact: false },
];

export function AdminNavbar() {
  const pathname = usePathname();
  // En la pantalla de acceso todavía no hay sesión que cerrar ni secciones que abrir.
  if (pathname === "/admin/login") return null;

  function isActive(href: string, exact: boolean) {
    return exact ? pathname === href : pathname.startsWith(href);
  }

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--line)] bg-[var(--paper)]/95 backdrop-blur-sm">
      <div className="mx-auto flex h-[3.6rem] max-w-[90rem] items-center justify-between px-4 sm:px-6">
        {/* Brand */}
        <Link href="/admin" className="flex items-center gap-2">
          <span className="adm-serif text-2xl">AvCenter</span>
          <span className="adm-help hidden sm:inline">Panel</span>
        </Link>

        {/* Nav links */}
        <nav className="flex items-center gap-1">
          {NAV_LINKS.map(({ href, label, exact }) => (
            <Link
              key={href}
              href={href}
              aria-current={isActive(href, exact) ? "page" : undefined}
              className={`px-2 py-2 text-[0.95rem] font-medium whitespace-nowrap sm:px-3 transition-colors ${
                isActive(href, exact) ? "text-[var(--ink)] underline decoration-1 underline-offset-[6px]" : "text-[var(--ink-soft)] hover:text-[var(--ink)]"
              }`}
            >
              {label}
            </Link>
          ))}
        </nav>

        {/* Logout */}
        <form action="/api/auth/logout" method="post">
          <button
            type="submit"
            className="whitespace-nowrap px-2 py-2 text-[0.95rem] text-[var(--ink-soft)] transition-colors hover:text-[var(--ink)] sm:px-3"
          >
            <span className="sm:hidden">Salir</span>
            <span className="hidden sm:inline">Cerrar sesión</span>
          </button>
        </form>
      </div>
    </header>
  );
}
