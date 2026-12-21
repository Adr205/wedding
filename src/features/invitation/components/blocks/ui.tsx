import type { ReactNode } from "react";

/** Piezas comunes de los bloques. Los colores salen de las variables --inv-* del tema. */

export function Section({ children, className = "", wide = false }: { children: ReactNode; className?: string; wide?: boolean }) {
  return <section className={`inv-section ${wide ? "!max-w-5xl" : ""} ${className}`}>{children}</section>;
}

export function Sheet({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`inv-sheet ${className}`}>{children}</div>;
}

/** Título de bloque: etiqueta opcional en cursiva y el título con la tipografía elegida. */
export function BlockTitle({
  label,
  children,
  size = "md",
  as: Tag = "h2",
}: {
  label?: string | null;
  children: ReactNode;
  size?: "sm" | "md" | "lg";
  as?: "h2" | "h3";
}) {
  const sizes = {
    sm: "text-[1.6rem] sm:text-[1.9rem]",
    md: "text-[2rem] sm:text-[2.5rem]",
    lg: "text-[2.4rem] sm:text-[3.2rem]",
  };
  return (
    <div className="mb-5">
      {label ? <p className="inv-label mb-1">{label}</p> : null}
      <Tag className={`inv-heading ${sizes[size]}`}>{children}</Tag>
    </div>
  );
}

/** Rombo pequeño entre dos líneas, en el color de acento. */
export function Ornament({ className = "" }: { className?: string }) {
  return (
    <div className={`flex items-center justify-center gap-3 ${className}`} aria-hidden>
      <span className="inv-rule w-12 sm:w-16" />
      <svg width="9" height="9" viewBox="0 0 10 10" className="inv-accent shrink-0">
        <path d="M5 0 L10 5 L5 10 L0 5 Z" fill="currentColor" />
      </svg>
      <span className="inv-rule w-12 sm:w-16" />
    </div>
  );
}
