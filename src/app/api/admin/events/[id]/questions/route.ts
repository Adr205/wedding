import { NextResponse } from "next/server";
import { eventForApi } from "@/features/guests/auth";
import { questionsInputSchema } from "@/features/guests/questions";
import { listQuestions, saveQuestions } from "@/features/guests/server";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_: Request, context: RouteContext) {
  const auth = await eventForApi((await context.params).id);
  if ("error" in auth) return auth.error;
  return NextResponse.json({ ok: true, questions: await listQuestions(auth.event.id) });
}

export async function PUT(request: Request, context: RouteContext) {
  const auth = await eventForApi((await context.params).id);
  if ("error" in auth) return auth.error;
  const parsed = questionsInputSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ message: parsed.error.issues[0]?.message ?? "Datos inválidos" }, { status: 422 });
  }
  const questions = await saveQuestions(auth.event.id, parsed.data);
  if (!questions) return NextResponse.json({ message: "No se pudieron guardar las preguntas" }, { status: 500 });
  return NextResponse.json({ ok: true, questions });
}
