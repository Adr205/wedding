"use client";

import { useMemo, useState } from "react";
import { toast } from "sonner";
import { MAX_QUESTIONS, type RsvpQuestion } from "@/features/guests/questions";
import type { AnswerRow } from "@/features/guests/server";

type Props = { eventId: string; initialQuestions: RsvpQuestion[]; answers: AnswerRow[] };

type Draft = { key: string; id?: string; label: string; kind: "text" | "choice"; optionsText: string; required: boolean };

const SUGGESTIONS: Omit<Draft, "key">[] = [
  { label: "¿Qué platillo prefieres?", kind: "choice", optionsText: "Carne\nPescado\nVegetariano", required: true },
  { label: "¿Tienes alguna alergia o restricción?", kind: "text", optionsText: "", required: false },
  { label: "Una canción que no puede faltar", kind: "text", optionsText: "", required: false },
  { label: "¿Necesitas transporte?", kind: "choice", optionsText: "Sí\nNo", required: false },
];

let seq = 0;
const newKey = () => `q${++seq}`;

const toDraft = (q: RsvpQuestion): Draft => ({
  key: newKey(),
  id: q.id,
  label: q.label,
  kind: q.kind,
  optionsText: q.options.join("\n"),
  required: q.required,
});

const optionsOf = (d: Draft) =>
  d.optionsText
    .split("\n")
    .map((o) => o.trim())
    .filter(Boolean);

export function QuestionsManager({ eventId, initialQuestions, answers }: Props) {
  const [questions, setQuestions] = useState(initialQuestions);
  const [drafts, setDrafts] = useState<Draft[]>(() => initialQuestions.map(toDraft));
  const [saving, setSaving] = useState(false);

  const dirty = useMemo(() => {
    const now = drafts.map((d) => [d.id ?? "", d.label.trim(), d.kind, d.kind === "choice" ? optionsOf(d).join("|") : "", d.required]);
    const was = questions.map((q) => [q.id, q.label, q.kind, q.kind === "choice" ? q.options.join("|") : "", q.required]);
    return JSON.stringify(now) !== JSON.stringify(was);
  }, [drafts, questions]);

  function patch(key: string, next: Partial<Draft>) {
    setDrafts((prev) => prev.map((d) => (d.key === key ? { ...d, ...next } : d)));
  }

  function move(index: number, dir: -1 | 1) {
    setDrafts((prev) => {
      const copy = [...prev];
      const target = index + dir;
      if (target < 0 || target >= copy.length) return prev;
      [copy[index], copy[target]] = [copy[target], copy[index]];
      return copy;
    });
  }

  function add(base?: Omit<Draft, "key">) {
    if (drafts.length >= MAX_QUESTIONS) return;
    setDrafts((prev) => [...prev, { key: newKey(), label: "", kind: "text", optionsText: "", required: false, ...base }]);
  }

  async function save() {
    for (const d of drafts) {
      if (!d.label.trim()) return toast.error("Hay una pregunta sin texto");
      if (d.kind === "choice" && optionsOf(d).length < 2) return toast.error(`"${d.label}" necesita al menos 2 opciones`);
    }
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/events/${eventId}/questions`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          drafts.map((d) => ({
            id: d.id,
            label: d.label.trim(),
            kind: d.kind,
            options: d.kind === "choice" ? optionsOf(d) : [],
            required: d.required,
          })),
        ),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message ?? "No se pudieron guardar");
      setQuestions(data.questions);
      setDrafts((data.questions as RsvpQuestion[]).map(toDraft));
      toast.success("Preguntas guardadas");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "No se pudieron guardar");
    } finally {
      setSaving(false);
    }
  }

  const people = answers.flatMap((a) => a.people.map((p) => ({ ...p, guestName: a.guestName, table: a.table })));
  const unused = SUGGESTIONS.filter((s) => !drafts.some((d) => d.label.trim() === s.label));

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)]">
      <section className="space-y-4">
        <div>
          <h2 className="adm-serif text-2xl">Preguntas</h2>
          <p className="adm-help mt-1 text-sm">
            Siempre se pide el nombre de cada acompañante. Agrega hasta {MAX_QUESTIONS} preguntas más; se contestan por
            persona.
          </p>
        </div>

        {drafts.length === 0 ? <p className="adm-help text-sm">Aún no hay preguntas. Puedes empezar con una sugerencia.</p> : null}

        <ol className="space-y-3">
          {drafts.map((d, i) => (
            <li key={d.key} className="adm-panel space-y-3 p-4">
              <div className="flex items-start gap-2">
                <label className="sr-only" htmlFor={`${d.key}-label`}>
                  Pregunta {i + 1}
                </label>
                <input
                  id={`${d.key}-label`}
                  value={d.label}
                  maxLength={140}
                  placeholder="Escribe la pregunta"
                  onChange={(e) => patch(d.key, { label: e.target.value })}
                  className="flex-1 rounded-lg border border-zinc-300 px-3 py-2 text-sm"
                />
                <button type="button" className="adm-icon" aria-label="Subir" disabled={i === 0} onClick={() => move(i, -1)}>
                  ↑
                </button>
                <button
                  type="button"
                  className="adm-icon"
                  aria-label="Bajar"
                  disabled={i === drafts.length - 1}
                  onClick={() => move(i, 1)}
                >
                  ↓
                </button>
                <button
                  type="button"
                  className="adm-icon adm-icon--danger"
                  aria-label="Quitar pregunta"
                  onClick={() => setDrafts((prev) => prev.filter((x) => x.key !== d.key))}
                >
                  ✕
                </button>
              </div>
              <div className="flex flex-wrap gap-2" role="group" aria-label="Tipo de respuesta">
                <button type="button" className="adm-choice rounded-full px-3 py-1 text-xs" aria-pressed={d.kind === "text"} onClick={() => patch(d.key, { kind: "text" })}>
                  Respuesta libre
                </button>
                <button type="button" className="adm-choice rounded-full px-3 py-1 text-xs" aria-pressed={d.kind === "choice"} onClick={() => patch(d.key, { kind: "choice" })}>
                  Opciones
                </button>
                <label className="ml-auto flex items-center gap-2 text-xs">
                  <input type="checkbox" checked={d.required} onChange={(e) => patch(d.key, { required: e.target.checked })} />
                  Obligatoria
                </label>
              </div>
              {d.kind === "choice" ? (
                <div>
                  <label htmlFor={`${d.key}-options`} className="text-xs text-zinc-500">
                    Opciones, una por línea
                  </label>
                  <textarea
                    id={`${d.key}-options`}
                    rows={3}
                    value={d.optionsText}
                    onChange={(e) => patch(d.key, { optionsText: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
                  />
                </div>
              ) : null}
            </li>
          ))}
        </ol>

        <div className="flex flex-wrap gap-2">
          <button type="button" className="adm-ghost text-sm" disabled={drafts.length >= MAX_QUESTIONS} onClick={() => add()}>
            Agregar pregunta
          </button>
          <button type="button" className="adm-button text-sm" disabled={saving || !dirty} onClick={() => void save()}>
            {saving ? "Guardando…" : "Guardar preguntas"}
          </button>
        </div>

        {unused.length > 0 && drafts.length < MAX_QUESTIONS ? (
          <div>
            <p className="adm-help text-xs">Sugerencias</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {unused.map((s) => (
                <button key={s.label} type="button" className="adm-choice rounded-full px-3 py-1 text-xs" onClick={() => add(s)}>
                  + {s.label}
                </button>
              ))}
            </div>
          </div>
        ) : null}

        {dirty && questions.length > 0 ? (
          <p className="text-xs text-amber-700">Si quitas una pregunta, sus respuestas dejan de mostrarse aquí y en el CSV.</p>
        ) : null}
      </section>

      <section className="min-w-0 space-y-4">
        <div>
          <h2 className="adm-serif text-2xl">Respuestas</h2>
          <p className="adm-help mt-1 text-sm">
            {people.length === 0
              ? "Aún nadie ha confirmado."
              : `${people.length} ${people.length === 1 ? "persona confirmada" : "personas confirmadas"} en ${answers.length} ${answers.length === 1 ? "invitación" : "invitaciones"}.`}
          </p>
        </div>

        {questions.some((q) => q.kind === "choice") && people.length > 0 ? (
          <div className="grid gap-3 sm:grid-cols-2">
            {questions
              .filter((q) => q.kind === "choice")
              .map((q) => {
                const unanswered = people.filter((p) => !p.answers[q.id]).length;
                return (
                  <div key={q.id} className="adm-panel p-4">
                    <p className="text-sm font-medium">{q.label}</p>
                    <ul className="mt-2 space-y-1 text-sm">
                      {q.options.map((o) => (
                        <li key={o} className="flex justify-between gap-3">
                          <span>{o}</span>
                          <span className="tabular-nums">{people.filter((p) => p.answers[q.id] === o).length}</span>
                        </li>
                      ))}
                      {unanswered > 0 ? (
                        <li className="adm-help flex justify-between gap-3">
                          <span>Sin responder</span>
                          <span className="tabular-nums">{unanswered}</span>
                        </li>
                      ) : null}
                    </ul>
                  </div>
                );
              })}
          </div>
        ) : null}

        {people.length > 0 ? (
          <div className="overflow-x-auto rounded-xl border border-[var(--line)]">
            <table className="w-full text-left text-sm">
              <thead className="text-xs text-zinc-500">
                <tr className="border-b border-[var(--line)]">
                  <th className="px-3 py-2 font-medium">Persona</th>
                  <th className="px-3 py-2 font-medium">Invitación</th>
                  <th className="px-3 py-2 font-medium">Mesa</th>
                  {questions.map((q) => (
                    <th key={q.id} className="px-3 py-2 font-medium">
                      {q.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {people.map((p) => (
                  <tr key={`${p.guestName}-${p.position}-${p.name}`} className="border-b border-[var(--line)] last:border-0">
                    <td className="px-3 py-2">{p.name}</td>
                    <td className="adm-help px-3 py-2">{p.position === 0 ? "Titular" : p.guestName}</td>
                    <td className="adm-help px-3 py-2">{p.table ?? "—"}</td>
                    {questions.map((q) => (
                      <td key={q.id} className="px-3 py-2">
                        {p.answers[q.id] ?? <span className="adm-help">—</span>}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
      </section>
    </div>
  );
}
