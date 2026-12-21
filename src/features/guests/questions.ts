import { z } from "zod";

/** Pregunta extra al confirmar. Se contesta por cada persona que asiste. */
export type RsvpQuestion = {
  id: string;
  label: string;
  kind: "text" | "choice";
  options: string[];
  required: boolean;
};

/** Una persona de la invitación: el titular (position 0) o un acompañante. */
export type GuestPerson = {
  position: number;
  name: string;
  answers: Record<string, string>;
};

export const MAX_QUESTIONS = 12;
export const MAX_ANSWER = 300;

/** Lo que guarda el panel: la lista completa de preguntas, en orden. */
export const questionsInputSchema = z
  .array(
    z
      .object({
        id: z.string().uuid().optional(),
        label: z.string().trim().min(1, "Escribe la pregunta").max(140),
        kind: z.enum(["text", "choice"]),
        options: z.array(z.string().trim().min(1).max(80)).max(12).default([]),
        required: z.boolean().default(false),
      })
      .refine((q) => q.kind === "text" || q.options.length >= 2, {
        message: "Una pregunta con opciones necesita al menos 2 opciones",
      }),
  )
  .max(MAX_QUESTIONS);

export type QuestionInput = z.infer<typeof questionsInputSchema>[number];

export const peopleInputSchema = z
  .array(
    z.object({
      name: z.string().trim().max(100).default(""),
      answers: z.record(z.string(), z.string().trim().max(MAX_ANSWER)).default({}),
    }),
  )
  .max(21);

/**
 * Revisa las respuestas contra las preguntas del evento y deja solo las válidas.
 * Devuelve un mensaje si falta una obligatoria o una opción no existe.
 */
export function cleanPeople(
  people: z.infer<typeof peopleInputSchema>,
  questions: RsvpQuestion[],
  mainName: string,
  count: number,
): { ok: true; people: GuestPerson[] } | { ok: false; message: string } {
  const out: GuestPerson[] = [];
  for (let i = 0; i < count; i++) {
    const raw = people[i] ?? { name: "", answers: {} };
    const name = i === 0 ? mainName : raw.name.trim();
    if (!name) return { ok: false, message: `Escribe el nombre del acompañante ${i}` };
    const answers: Record<string, string> = {};
    for (const q of questions) {
      const value = (raw.answers[q.id] ?? "").trim();
      if (!value) {
        if (q.required) return { ok: false, message: `Falta responder "${q.label}" para ${name}` };
        continue;
      }
      if (q.kind === "choice" && !q.options.includes(value)) {
        return { ok: false, message: `Elige una opción de "${q.label}" para ${name}` };
      }
      answers[q.id] = value;
    }
    out.push({ position: i, name, answers });
  }
  return { ok: true, people: out };
}

export const DEFAULT_REMINDER =
  "Hola {nombre}, te recordamos la invitación a {evento}. ¿Nos confirmas si podrás acompañarnos? Aquí está tu invitación: {link}";

/** Arma el texto del recordatorio con el nombre, el evento y el link del invitado. */
export function fillReminder(template: string | null | undefined, values: { nombre: string; evento: string; link: string }) {
  return (template?.trim() || DEFAULT_REMINDER)
    .replaceAll("{nombre}", values.nombre)
    .replaceAll("{evento}", values.evento)
    .replaceAll("{link}", values.link);
}

/** Link de WhatsApp. Sin número abre WhatsApp para elegir el contacto. Un número de 10 dígitos se toma como de México. */
export function whatsappUrl(phone: string | null | undefined, text: string) {
  let digits = (phone ?? "").replace(/[^\d]/g, "");
  if (digits.length === 10) digits = `52${digits}`;
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}
