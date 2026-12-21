import { AdminPageHeader } from "@/features/admin/components/AdminPageHeader";
import { SeatingManager } from "@/features/admin/components/SeatingManager";
import { getEventBundle } from "@/features/admin/data/events";
import { listGuests } from "@/features/admin/data/guests";
import { listTables } from "@/features/admin/data/tables";
import { requirePageUser } from "@/lib/auth/requireUser";
import { getMyRole, isSuperAdmin } from "@/lib/auth/getRole";

type SeatingPageProps = {
  params: Promise<{ id: string }>;
};

export default async function SeatingPage({ params }: SeatingPageProps) {
  const user = await requirePageUser();
  const { id } = await params;
  const superAdmin = isSuperAdmin(await getMyRole(user.id));

  const [bundle, tables, guests] = await Promise.all([
    getEventBundle(id, user.id, superAdmin),
    listTables(id, user.id, superAdmin),
    listGuests(id, user.id, superAdmin),
  ]);

  if (!bundle) {
    return (
      <main className="mx-auto w-full max-w-5xl flex-1 space-y-4 px-6 py-10">
        <h1 className="adm-serif text-4xl">No encontramos esta invitación</h1>
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 space-y-8 px-4 py-10 sm:px-6">
      <AdminPageHeader backHref={`/admin/events/${id}`} backLabel={`Volver a ${bundle.title}`} title="Mesas" help="Arrastra a tus invitados a las mesas. Puedes sentar a cualquiera, haya confirmado o no." />

      <SeatingManager
        eventId={id}
        initialTables={tables}
        initialGuests={guests}
      />
    </main>
  );
}
