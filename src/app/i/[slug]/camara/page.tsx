import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { CameraApp } from "@/features/camera/components/CameraApp";
import { RememberCameraToken } from "@/features/camera/components/RememberCameraToken";
import { TableEntry } from "@/features/camera/components/TableEntry";
import { getCameraContext, getCameraGuest, listGuestPhotos } from "@/features/camera/server";
import { cormorant, instrumentSans } from "@/features/landing/fonts";
import { DEFAULT_EVENT_TZ } from "@/lib/dates";
import "@/features/camera/camera.css";

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export const metadata: Metadata = {
  title: "Cámara de invitados",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#0d0b0a",
  viewportFit: "cover",
};

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

/**
 * Cámara de invitados. Se entra con ?t= (token de cámara) o ?g= (link personal de
 * la invitación). Sin token, es la entrada del QR de mesa: pide el nombre.
 */
export default async function CameraPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const query = await searchParams;
  const token = one(query.t) || one(query.g);

  const ctx = await getCameraContext(slug);
  if (!ctx || ctx.state === "disabled") notFound();

  const names = ctx.event.honoree_names || ctx.event.title;
  const fonts = `${instrumentSans.variable} ${cormorant.variable}`;
  const guest = token ? await getCameraGuest(ctx, token) : null;

  if (!guest) {
    return (
      <div className={fonts}>
        <TableEntry slug={ctx.event.slug} title={ctx.title} names={names} invalidLink={Boolean(token)} />
      </div>
    );
  }

  const photos = ctx.state === "revealed" ? await listGuestPhotos(guest.id) : [];
  // Si entró con el link personal, regresa a su invitación personal.
  const invitationHref = one(query.g) ? `/i/${ctx.event.slug}?g=${one(query.g)}` : `/i/${ctx.event.slug}`;

  return (
    <div className={fonts}>
      <RememberCameraToken slug={ctx.event.slug} token={guest.cameraToken} />
      <CameraApp
        slug={ctx.event.slug}
        token={guest.cameraToken}
        title={ctx.title}
        names={names}
        timeZone={ctx.event.timezone || DEFAULT_EVENT_TZ}
        invitationHref={invitationHref}
        initial={{
          state: ctx.state,
          opensAt: ctx.opensAt,
          closesAt: ctx.closesAt,
          guestName: guest.name,
          limit: guest.limit,
          used: guest.used,
          photos,
        }}
      />
    </div>
  );
}
