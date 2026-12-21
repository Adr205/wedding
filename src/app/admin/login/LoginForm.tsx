"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { toast } from "sonner";

export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "error">("idle");
  const [errorMessage, setErrorMessage] = useState("");

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus("loading");
    setErrorMessage("");

    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });

    if (!res.ok) {
      const data = (await res.json()) as { message?: string };
      const msg = data.message ?? "No se pudo iniciar sesión";
      setErrorMessage(msg);
      setStatus("error");
      toast.error(msg);
      return;
    }

    toast.success("Sesión iniciada correctamente");
    router.push("/admin");
    router.refresh();
  }

  return (
    <main className="grid min-h-screen flex-1 lg:grid-cols-[1.1fr_1fr]">
      {/* Foto: con licencia de Unsplash, la misma de la landing (créditos abajo) */}
      <div className="relative hidden overflow-hidden lg:block">
        <Image
          src="https://images.unsplash.com/photo-1750735677308-34756dc5e821"
          alt="Mesa larga de banquete decorada con velas y flores"
          fill
          sizes="55vw"
          className="object-cover"
          priority
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/10 to-transparent" />
        <p className="adm-serif absolute bottom-10 left-10 max-w-md text-4xl leading-tight text-[#fbf8f3]">
          Tu invitación, lista para abrirse.
        </p>
        <p className="absolute bottom-4 right-4 text-xs text-white/70">Foto: Hồng Xuân Văn en Unsplash</p>
      </div>

      <div className="flex flex-col px-6 py-8 sm:px-12">
        <Link href="/" className="adm-serif text-2xl">
          AvCenter
        </Link>

        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-12">
          <h1 className="adm-serif text-5xl leading-none">Entra a tu panel</h1>
          <p className="adm-help mt-3 text-base">Con el correo y la contraseña de tu cuenta.</p>

          <form onSubmit={onSubmit} className="mt-10 space-y-5">
            <label className="flex flex-col gap-1.5 text-sm font-medium">
              Correo electrónico
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="tu@correo.com"
              />
            </label>

            <label className="flex flex-col gap-1.5 text-sm font-medium">
              Contraseña
              <input
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </label>

            {status === "error" ? (
              <p className="border-l-2 border-[#b3261e] pl-3 text-sm text-[#b3261e]" role="alert">
                {errorMessage}
              </p>
            ) : null}

            <button type="submit" disabled={status === "loading"} className="adm-button w-full">
              {status === "loading" ? "Entrando…" : "Entrar"}
            </button>
          </form>

          <Link href="/" className="adm-help mt-8 underline decoration-1 underline-offset-4 hover:text-[var(--ink)]">
            Volver al inicio
          </Link>
        </div>
      </div>
    </main>
  );
}
