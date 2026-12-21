import Link from "next/link";
import { EventForm } from "@/features/admin/components/EventForm";
import { GuestManager } from "@/features/admin/components/GuestManager";
import { QRDownloadButton } from "@/features/admin/components/QRDownloadButton";
import { getDraftEventDefaults, getEventBundle } from "@/features/admin/data/events";
import { listGuests } from "@/features/admin/data/guests";
import { requirePageUser } from "@/lib/auth/requireUser";
import { getMyRole, isSuperAdmin } from "@/lib/auth/getRole";
import { MusicManager } from "@/features/guests/components/MusicManager";
import { getGuestSettings } from "@/features/guests/server";
import { createServiceClient } from "@/lib/supabase/serviceClient";

type AdminEventDetailPageProps = {
  params: Promise<{ id: string }>;
};

export default async function AdminEventDetailPage({ params }: AdminEventDetailPageProps) {
  const user = await requirePageUser();
  const { id } = await params;
  const role = await getMyRole(user.id);
  const superAdmin = isSuperAdmin(role);

  if (id === "new") {
    return (
      <main className="mx-auto w-full max-w-[90rem] flex-1 px-4 pb-10 sm:px-6">
        <EventForm mode="create" initialValues={getDraftEventDefaults()} />
      </main>
    );
  }

  const [bundle, guests] = await Promise.all([
    getEventBundle(id, user.id, superAdmin),
    listGuests(id, user.id, superAdmin),
  ]);

  if (!bundle) {
    return (
      <main className="mx-auto w-full max-w-5xl flex-1 space-y-4 px-6 py-10">
        <h1 className="adm-serif text-4xl">No encontramos esta invitación</h1>
      </main>
    );
  }

  // Ajustes de invitados y canción: se leen después de comprobar que el evento es suyo.
  const [settings, { data: music }] = await Promise.all([
    getGuestSettings(id),
    createServiceClient().from("event_themes").select("music_url, music_title").eq("event_id", id).maybeSingle(),
  ]);

  const linkClass = "adm-ghost text-sm";

  return (
    <main className="mx-auto w-full max-w-[90rem] flex-1 px-4 pb-10 sm:px-6">
      <EventForm
        mode="edit"
        eventId={id}
        initialValues={bundle}
        toolbar={
          <>
            <QRDownloadButton eventId={id} slug={bundle.slug} />
            <Link href={`/admin/events/${id}/seating`} className={linkClass}>
              Mesas
            </Link>
            <Link href={`/admin/events/${id}/moderation`} className={linkClass}>
              Moderación
            </Link>
            <Link href={`/admin/events/${id}/confirmacion`} className={linkClass}>
              Confirmación
            </Link>
            <Link href={`/admin/events/${id}/recepcion`} className={linkClass}>
              Recepción
            </Link>
            <Link href={`/admin/events/${id}/camara`} className={linkClass}>
              Cámara
            </Link>
            <Link href={bundle.is_published ? `/i/${bundle.slug}` : `/admin/events/${id}/preview`} target="_blank" className={linkClass}>
              {bundle.is_published ? "Abrir publicada" : "Abrir en otra pestaña"}
            </Link>
          </>
        }
        guests={
          <GuestManager
            eventId={id}
            slug={bundle.slug}
            eventTitle={bundle.title}
            isPublished={bundle.is_published}
            initialGuests={guests}
            reminderTemplate={settings.reminder_template}
          />
        }
        music={<MusicManager eventId={id} initialUrl={music?.music_url ?? null} initialTitle={music?.music_title ?? null} />}
      />
    </main>
  );
}
