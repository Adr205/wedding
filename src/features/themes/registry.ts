import type { ThemeDefinition } from "@/features/themes/types";

// Los colores viven en src/features/invitation/invitation.css (variables --inv-*).
// Las claves no cambian para que los eventos ya guardados sigan funcionando.
const base = {
  className: "bg-[var(--inv-paper)] text-[var(--inv-ink)]",
  textClassName: "text-[var(--inv-ink)]",
  ctaClassName: "inv-button",
  overlayClassName: "inv-veil",
  renderHeroTitle: (invitation: Parameters<ThemeDefinition["renderHeroTitle"]>[0]) => invitation.event.title,
};

const themes: ThemeDefinition[] = [
  { key: "elegant", name: "Marfil", swatch: { paper: "#f6f1ea", sheet: "#fbf8f3", ink: "#2b2320", accent: "#9a7640" }, ...base },
  { key: "floral", name: "Rubor", swatch: { paper: "#f7eded", sheet: "#fdf7f6", ink: "#3a2128", accent: "#a35d6a" }, ...base },
  { key: "golden", name: "Dorado", swatch: { paper: "#f5eedf", sheet: "#fcf8ef", ink: "#33270f", accent: "#a8802f" }, ...base },
  { key: "modern", name: "Noche", swatch: { paper: "#1b1918", sheet: "#252220", ink: "#f1ece6", accent: "#c9a86a" }, ...base },
];

const defaultTheme = themes[0]!;

export function getThemeByKey(themeKey?: string) {
  return themes.find((theme) => theme.key === themeKey) ?? defaultTheme;
}

export const availableThemes = themes;
