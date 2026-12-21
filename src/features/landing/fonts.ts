import { Cormorant_Garamond, Instrument_Sans } from "next/font/google";

// Texto de la landing.
export const instrumentSans = Instrument_Sans({
  variable: "--font-instrument",
  subsets: ["latin"],
});

// Solo para las muestras de invitación (misma fuente que la invitación de ejemplo).
export const cormorant = Cormorant_Garamond({
  variable: "--font-cormorant",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});
