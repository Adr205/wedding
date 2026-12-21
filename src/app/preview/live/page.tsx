import type { Metadata } from "next";
import { LivePreview } from "@/features/admin/preview/LivePreview";

export const metadata: Metadata = {
  title: "Vista previa",
  robots: { index: false, follow: false },
};

// Sin datos propios: el editor le manda el borrador por postMessage.
export default function LivePreviewPage() {
  return <LivePreview />;
}
