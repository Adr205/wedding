import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { InvitationRenderer } from "@/features/invitation/components/InvitationRenderer";
import { getInvitationBySlug } from "@/features/invitation/data/getInvitationBySlug";
import {
  DEMO_SLUG,
  buildDemoInvitation,
  type DemoOverrides,
} from "@/features/invitation/data/demoInvitation";
import { buildInvitationMetadata } from "@/features/invitation/seo/buildInvitationMetadata";

type InvitationPageProps = {
  params: Promise<{ slug: string }>;
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({
  params,
}: InvitationPageProps): Promise<Metadata> {
  const { slug } = await params;
  const invitation = await getInvitationBySlug(slug);

  if (!invitation) {
    if (slug === DEMO_SLUG) {
      return {
        title: "Invitación de ejemplo · AvCenter",
        description: "Así se ve una invitación digital hecha con AvCenter.",
        robots: { index: false },
      };
    }
    return {
      title: "Invitación",
      description: "Invitación digital",
    };
  }

  return buildInvitationMetadata(invitation);
}

export default async function InvitationPage({ params, searchParams }: InvitationPageProps) {
  const { slug } = await params;

  const invitation = await getInvitationBySlug(slug);

  if (!invitation) {
    // Sin evento real con slug "demo": mostramos la invitación de ejemplo,
    // personalizada con lo que el visitante escribió en la landing.
    if (slug === DEMO_SLUG) {
      const query = (await searchParams) ?? {};
      return <InvitationRenderer invitation={buildDemoInvitation(query as DemoOverrides)} />;
    }
    notFound();
  }

  return <InvitationRenderer invitation={invitation} />;
}
