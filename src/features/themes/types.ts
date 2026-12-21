import type { FullInvitation } from "@/features/invitation/types";

export type ThemeDefinition = {
  key: string;
  name: string;
  /** Colores del tema (los mismos que en invitation.css), para muestras en el editor y la landing. */
  swatch: { paper: string; sheet: string; ink: string; accent: string };
  /** Clases del fondo y el texto cuando no hay foto de fondo */
  className: string;
  /** Solo el color del texto, cuando hay foto de fondo */
  textClassName: string;
  /** Botón principal (confirmación, mensajes, fotos) */
  ctaClassName: string;
  /** Velo sobre la foto de fondo para que el texto se lea */
  overlayClassName: string;
  renderHeroTitle: (invitation: FullInvitation) => string;
};
