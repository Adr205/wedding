"use client";

import { useEffect, useRef, useState } from "react";
import type { GuestPerson, RsvpQuestion } from "@/features/guests/questions";
import { CheckinPass } from "@/features/rsvp/CheckinPass";

type RSVPFormProps = {
  slug: string;
  ctaClassName: string;
  headingFont?: string;
  questions?: RsvpQuestion[];
};

type State = "idle" | "loading" | "success" | "declined" | "error";

type Prefill = {
  guest_name: string;
  max_plus_ones: number;
  confirmation_status: "pending" | "confirmed" | "declined";
  table_name: string | null;
  plus_ones: number;
  people: GuestPerson[];
  checkin_token: string | null;
};

type PersonDraft = { name: string; answers: Record<string, string> };

const emptyPerson = (): PersonDraft => ({ name: "", answers: {} });

export function RSVPForm({ slug, ctaClassName, questions = [] }: RSVPFormProps) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [plusOnes, setPlusOnes] = useState(0);
  const [people, setPeople] = useState<PersonDraft[]>([emptyPerson()]);
  const [state, setState] = useState<State>("idle");
  const [errorMsg, setErrorMsg] = useState("");
  const [website, setWebsite] = useState(""); // honeypot

  // Personalized invite state
  const tokenRef = useRef<string | null>(null);
  const [isPersonalized, setIsPersonalized] = useState(false);
  const [maxPlusOnes, setMaxPlusOnes] = useState(10);
  const [nameLocked, setNameLocked] = useState(false);
  const [tableName, setTableName] = useState<string | null>(null);
  const [checkinToken, setCheckinToken] = useState<string | null>(null);

  // Read personalized token from the URL and prefill the guest's data.
  useEffect(() => {
    const g = new URLSearchParams(window.location.search).get("g");
    if (!g) return;
    tokenRef.current = g;

    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`/api/public/invitations/${slug}/guest?token=${encodeURIComponent(g)}`);
        if (!res.ok || cancelled) return;
        const data = (await res.json()) as { ok: boolean; guest?: Prefill };
        if (cancelled || !data.ok || !data.guest) return;
        const guest = data.guest;
        setName(guest.guest_name);
        setNameLocked(true);
        setMaxPlusOnes(guest.max_plus_ones);
        setTableName(guest.table_name);
        setIsPersonalized(true);
        setCheckinToken(guest.checkin_token);
        if (guest.people.length) {
          setPlusOnes(Math.min(guest.plus_ones, guest.max_plus_ones));
          setPeople(guest.people.map((p) => ({ name: p.name, answers: p.answers })));
        }
        if (guest.confirmation_status === "confirmed") setState("success");
        if (guest.confirmation_status === "declined") setState("declined");
      } catch {
        // Non-personalized fallback: form stays open.
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [slug]);

  // Una ficha por persona que viene: el titular y cada acompañante.
  const count = 1 + plusOnes;
  const visiblePeople = Array.from({ length: count }, (_, i) => people[i] ?? emptyPerson());
  const asksPerPerson = questions.length > 0 || plusOnes > 0;

  function patchPerson(index: number, next: Partial<PersonDraft>) {
    setPeople((prev) => {
      const copy = Array.from({ length: Math.max(prev.length, index + 1) }, (_, i) => prev[i] ?? emptyPerson());
      copy[index] = { ...copy[index], ...next, answers: { ...copy[index].answers, ...(next.answers ?? {}) } };
      return copy;
    });
  }

  async function submit(attending: boolean) {
    setState("loading");
    setErrorMsg("");

    try {
      const res = await fetch("/api/public/rsvp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug,
          token: tokenRef.current ?? undefined,
          name,
          phone: phone || null,
          plus_ones: attending ? plusOnes : 0,
          attending,
          people: attending ? visiblePeople : [],
          website,
        }),
      });

      const data = (await res.json().catch(() => ({}))) as { message?: string; checkin_token?: string | null };
      if (!res.ok) {
        setErrorMsg(data.message ?? "Error al confirmar");
        setState("error");
        return;
      }

      setCheckinToken(data.checkin_token ?? null);
      setState(attending ? "success" : "declined");
    } catch {
      setErrorMsg("No se pudo enviar tu respuesta. Intenta de nuevo.");
      setState("error");
    }
  }

  if (state === "success") {
    return (
      <div className="text-center py-6 px-4">
        <p className="inv-heading mb-2 text-[2rem]">¡Confirmado!</p>
        <p className="inv-soft text-lg">Gracias {name}, te esperamos con mucho gusto.</p>
        {tableName ? (
          <p className="mt-5 inline-block border border-[color-mix(in_srgb,var(--inv-accent)_60%,transparent)] px-5 py-2">
            Tu mesa: <strong>{tableName}</strong>
          </p>
        ) : null}
        {checkinToken ? <CheckinPass code={checkinToken} name={name} people={count} /> : null}
        {isPersonalized ? (
          <button type="button" onClick={() => setState("idle")} className="inv-link inv-soft mt-6 w-full justify-center">
            Cambiar mi respuesta
          </button>
        ) : null}
      </div>
    );
  }

  if (state === "declined") {
    return (
      <div className="text-center py-6 px-4">
        <p className="inv-heading mb-2 text-[2rem]">Gracias por avisar</p>
        <p className="inv-soft text-lg">Te vamos a extrañar, {name || "esperamos verte pronto"}.</p>
        {isPersonalized ? (
          <button type="button" onClick={() => setState("idle")} className="inv-link inv-soft mt-6 w-full justify-center">
            Cambiar mi respuesta
          </button>
        ) : null}
      </div>
    );
  }

  const plusOnesOptions = Math.min(maxPlusOnes, 10) + 1;

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit(true);
      }}
      className="w-full max-w-sm mx-auto space-y-3"
    >
      <div className="flex flex-col gap-1.5 text-left">
        <label className="inv-field-label" htmlFor="rsvp-name">Tu nombre</label>
        <input
          id="rsvp-name"
          type="text"
          required
          minLength={2}
          maxLength={100}
          readOnly={nameLocked}
          placeholder="Nombre completo"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className={`inv-field ${nameLocked ? "opacity-80 cursor-default" : ""}`}
        />
      </div>

      <div className="flex flex-col gap-1.5 text-left">
        <label className="inv-field-label" htmlFor="rsvp-phone">Teléfono (opcional)</label>
        <input
          id="rsvp-phone"
          type="tel"
          maxLength={20}
          placeholder="+52 000 000 0000"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          className="inv-field"
        />
      </div>

      {maxPlusOnes > 0 ? (
        <div className="flex flex-col gap-1.5 text-left">
          <label className="inv-field-label" htmlFor="rsvp-plus">Acompañantes</label>
          <select
            id="rsvp-plus"
            value={plusOnes}
            onChange={(e) => setPlusOnes(Number(e.target.value))}
            className="inv-field"
          >
            {Array.from({ length: plusOnesOptions }, (_, i) => (
              <option key={i} value={i}>
                {i === 0 ? "Solo yo" : i === 1 ? "1 acompañante" : `${i} acompañantes`}
              </option>
            ))}
          </select>
        </div>
      ) : null}

      {asksPerPerson
        ? visiblePeople.map((person, i) =>
            i === 0 && questions.length === 0 ? null : (
              <fieldset
                key={i}
                className="space-y-3 border-t border-[color-mix(in_srgb,var(--inv-accent)_35%,transparent)] pt-4 text-left"
              >
                <legend className="inv-field-label pr-2">{i === 0 ? name.trim() || "Tú" : `Acompañante ${i}`}</legend>
                {i > 0 ? (
                  <div className="flex flex-col gap-1.5">
                    <label className="inv-field-label" htmlFor={`rsvp-p${i}-name`}>Nombre</label>
                    <input
                      id={`rsvp-p${i}-name`}
                      type="text"
                      required
                      maxLength={100}
                      placeholder="Nombre completo"
                      value={person.name}
                      onChange={(e) => patchPerson(i, { name: e.target.value })}
                      className="inv-field"
                    />
                  </div>
                ) : null}
                {questions.map((q) => {
                  const id = `rsvp-p${i}-${q.id}`;
                  const value = person.answers[q.id] ?? "";
                  return (
                    <div key={q.id} className="flex flex-col gap-1.5">
                      <label className="inv-field-label" htmlFor={id}>
                        {q.label}
                        {q.required ? "" : " (opcional)"}
                      </label>
                      {q.kind === "choice" ? (
                        <select
                          id={id}
                          required={q.required}
                          value={value}
                          onChange={(e) => patchPerson(i, { answers: { [q.id]: e.target.value } })}
                          className="inv-field"
                        >
                          <option value="">Elige una opción</option>
                          {q.options.map((o) => (
                            <option key={o} value={o}>
                              {o}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <input
                          id={id}
                          type="text"
                          required={q.required}
                          maxLength={300}
                          value={value}
                          onChange={(e) => patchPerson(i, { answers: { [q.id]: e.target.value } })}
                          className="inv-field"
                        />
                      )}
                    </div>
                  );
                })}
              </fieldset>
            ),
          )
        : null}

      {/* Honeypot — visually hidden, ignored by humans */}
      <input
        type="text"
        name="website"
        tabIndex={-1}
        autoComplete="off"
        value={website}
        onChange={(e) => setWebsite(e.target.value)}
        aria-hidden
        className="hidden"
      />

      {state === "error" ? (
        <p role="alert" className="text-sm text-[#b3261e] text-center">{errorMsg}</p>
      ) : null}

      <button
        type="submit"
        disabled={state === "loading"}
        className={`w-full disabled:opacity-60 ${ctaClassName}`}
      >
        {state === "loading" ? "Enviando…" : "Confirmar asistencia"}
      </button>

      {isPersonalized ? (
        <button
          type="button"
          disabled={state === "loading"}
          onClick={() => submit(false)}
          className="inv-link inv-soft w-full justify-center disabled:opacity-40"
        >
          No podré asistir
        </button>
      ) : null}
    </form>
  );
}
