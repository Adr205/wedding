import { AdminPageHeader } from "@/features/admin/components/AdminPageHeader";
import { ModerationManager } from "@/features/admin/components/ModerationManager";
import { getEventBundle } from "@/features/admin/data/events";
import { listMessages, listUploads } from "@/features/admin/data/community";
import { requirePageUser } from "@/lib/auth/requireUser";
import { getMyRole, isSuperAdmin } from "@/lib/auth/getRole";

type ModerationPageProps = {
  params: Promise<{ id: string }>;
};

export default async function ModerationPage({ params }: ModerationPageProps) {
  const user = await requirePageUser();
  const { id } = await params;
  const superAdmin = isSuperAdmin(await getMyRole(user.id));

  const [bundle, messages, uploads] = await Promise.all([
    getEventBundle(id, user.id, superAdmin),
    listMessages(id, user.id, superAdmin),
    listUploads(id, user.id, superAdmin),
  ]);

  if (!bundle) {
    return (
      <main className="mx-auto w-full max-w-5xl flex-1 space-y-4 px-6 py-10">
        <h1 className="adm-serif text-4xl">No encontramos esta invitación</h1>
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-5xl flex-1 space-y-8 px-4 py-10 sm:px-6">
      <AdminPageHeader backHref={`/admin/events/${id}`} backLabel={`Volver a ${bundle.title}`} title="Moderación" help="Aprueba o quita los mensajes y fotos de tus invitados. En la invitación solo aparece lo aprobado." />

      <ModerationManager eventId={id} initialMessages={messages} initialUploads={uploads} />
    </main>
  );
}
