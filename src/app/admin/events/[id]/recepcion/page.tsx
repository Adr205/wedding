import { headers } from "next/headers";
import { AdminPageHeader } from "@/features/admin/components/AdminPageHeader";
import { ReceptionDesk } from "@/features/guests/components/ReceptionDesk";
import { ReceptionLink } from "@/features/guests/components/ReceptionLink";
import { publicGuests } from "@/features/guests/reception";
import { getGuestSettings, listReceptionGuests, ownedEvent } from "@/features/guests/server";
import { requirePageUser } from "@/lib/auth/requireUser";
import { getMyRole, isSuperAdmin } from "@/lib/auth/getRole";

type Props = { params: Promise<{ id: string }> };

export default async function ReceptionAdminPage({ params }: Props) {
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

  const [settings, guests] = await Promise.all([getGuestSettings(id), listReceptionGuests(id)]);
  const h = await headers();
  const origin = process.env.NEXT_PUBLIC_BASE_URL ?? `${h.get("x-forwarded-proto") ?? "https"}://${h.get("host")}`;

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 space-y-8 px-4 py-10 sm:px-6">
      <AdminPageHeader
        backHref={`/admin/events/${id}`}
        backLabel={`Volver a ${event.title}`}
        title="Recepción"
        help="Cada invitado recibe un QR en su invitación al confirmar. En la puerta se escanea y aquí ves quién va llegando."
      />
      <div className="grid gap-8 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
        <ReceptionLink eventId={id} origin={origin} initial={settings} isPublished={event.is_published} />
        <ReceptionDesk endpoint={`/api/admin/events/${id}/reception`} initialGuests={publicGuests(guests)} timeZone={event.timezone ?? undefined} />
      </div>
    </main>
  );
}
