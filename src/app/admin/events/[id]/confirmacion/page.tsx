import { AdminPageHeader } from "@/features/admin/components/AdminPageHeader";
import { QuestionsManager } from "@/features/guests/components/QuestionsManager";
import { listAnswers, listQuestions, ownedEvent } from "@/features/guests/server";
import { requirePageUser } from "@/lib/auth/requireUser";
import { getMyRole, isSuperAdmin } from "@/lib/auth/getRole";

type Props = { params: Promise<{ id: string }> };

export default async function ConfirmationAdminPage({ params }: Props) {
  const user = await requirePageUser();
  const { id } = await params;
  const event = await ownedEvent(id, user.id, isSuperAdmin(await getMyRole(user.id)));

  if (!event) {
    return (
      <main className="mx-auto w-full max-w-5xl flex-1 space-y-4 px-6 py-10">
        <h1 className="adm-serif text-4xl">No encontramos esta invitación</h1>
      </main>
    );
  }

  const [questions, answers] = await Promise.all([listQuestions(id), listAnswers(id)]);

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 space-y-8 px-4 py-10 sm:px-6">
      <AdminPageHeader
        backHref={`/admin/events/${id}`}
        backLabel={`Volver a ${event.title}`}
        title="Confirmación"
        help="Al confirmar, cada invitado escribe el nombre de sus acompañantes y contesta tus preguntas por cada persona."
      >
        <a href={`/api/admin/events/${id}/rsvp-csv`} download className="adm-ghost text-sm">
          Descargar respuestas (CSV)
        </a>
      </AdminPageHeader>
      <QuestionsManager eventId={id} initialQuestions={questions} answers={answers} />
    </main>
  );
}
