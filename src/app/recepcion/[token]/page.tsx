import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { ReceptionDesk } from "@/features/guests/components/ReceptionDesk";
import { publicGuests } from "@/features/guests/reception";
import { listReceptionGuests, receptionByToken } from "@/features/guests/server";
import { isUuid } from "@/features/camera/server";
import { cormorant, instrumentSans } from "@/features/landing/fonts";
import { createServiceClient } from "@/lib/supabase/serviceClient";
import "@/features/admin/admin.css";

export const metadata: Metadata = { title: "Recepción", robots: { index: false, follow: false } };
export const viewport: Viewport = { themeColor: "#f6f1ea" };

type Props = { params: Promise<{ token: string }> };

/** Página para quien recibe en la puerta: abre con el link secreto, sin cuenta. */
export default async function ReceptionPage({ params }: Props) {
  const { token } = await params;
  const event = isUuid(token) ? await receptionByToken(token) : null;
  if (!event) notFound();

  const [guests, { data: tz }] = await Promise.all([
    listReceptionGuests(event.id),
    createServiceClient().from("events").select("timezone").eq("id", event.id).maybeSingle(),
  ]);

  return (
    <div className={`adm ${instrumentSans.variable} ${cormorant.variable}`}>
      <main className="mx-auto w-full max-w-xl space-y-6 px-4 py-8">
        <header>
          <p className="adm-help text-sm">Recepción</p>
          <h1 className="adm-serif mt-1 text-4xl leading-tight">{event.honoree_names || event.title}</h1>
        </header>
        <ReceptionDesk
          endpoint={`/api/public/reception/${token}`}
          initialGuests={publicGuests(guests)}
          timeZone={tz?.timezone ?? undefined}
        />
      </main>
    </div>
  );
}
