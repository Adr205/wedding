import { headers } from "next/headers";
import { AdminPageHeader } from "@/features/admin/components/AdminPageHeader";
import { getCameraAdmin } from "@/features/camera/admin";
import { CameraManager } from "@/features/camera/components/CameraManager";
import { requirePageUser } from "@/lib/auth/requireUser";
import { getMyRole, isSuperAdmin } from "@/lib/auth/getRole";

type Props = { params: Promise<{ id: string }> };

export default async function CameraAdminPage({ params }: Props) {
  const user = await requirePageUser();
  const { id } = await params;
  const data = await getCameraAdmin(id, user.id, isSuperAdmin(await getMyRole(user.id)));

  if (!data) {
    return (
      <main className="mx-auto w-full max-w-5xl flex-1 space-y-4 px-6 py-10">
        <h1 className="adm-serif text-4xl">No encontramos esta invitación</h1>
      </main>
    );
  }

  const h = await headers();
  const origin = process.env.NEXT_PUBLIC_BASE_URL ?? `${h.get("x-forwarded-proto") ?? "https"}://${h.get("host")}`;

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 space-y-8 px-4 py-10 sm:px-6">
      <AdminPageHeader
        backHref={`/admin/events/${id}`}
        backLabel={`Volver a ${data.event.title}`}
        title="Cámara de invitados"
        help="Tus invitados toman fotos desde su celular, con un número limitado cada uno. Se guardan aquí y ellos ven las suyas al día siguiente."
      />
      <CameraManager eventId={id} initial={data} origin={origin} />
    </main>
  );
}
