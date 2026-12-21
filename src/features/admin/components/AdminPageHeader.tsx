import Link from "next/link";
import type { ReactNode } from "react";

/** Cabecera de las páginas internas del panel (Mesas, Moderación…). */
export function AdminPageHeader({
  backHref,
  backLabel,
  title,
  help,
  children,
}: {
  backHref: string;
  backLabel: string;
  title: string;
  help?: string;
  children?: ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--line)] pb-6">
      <div className="max-w-2xl">
        <Link href={backHref} className="adm-help underline decoration-1 underline-offset-4 hover:text-[var(--ink)]">
          {backLabel}
        </Link>
        <h1 className="adm-serif mt-3 text-5xl leading-none">{title}</h1>
        {help ? <p className="adm-help mt-3 text-base">{help}</p> : null}
      </div>
      {children}
    </header>
  );
}
