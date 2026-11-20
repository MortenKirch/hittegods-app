import { useMemo } from "react";

import { colors } from "@/constants/theme";
import { useOrganization } from "@/context/organization";
import { darken, lighten, mix, textColorOn } from "@/lib/colors";

/** The colors of the header, bottom menu and front page. */
export type Brand = {
  headerFrom: string;
  headerTo: string;
  navFrom: string;
  navTo: string;
  navBorder: string;
  cameraFrom: string;
  cameraTo: string;
  /** Text and icons on the header and menu. */
  onHeader: string;
  /** Highlights: the active tab, the camera ring, "ORGANISATION". */
  accent: string;
  accentMuted: string;
  /** A light version of the primary color, e.g. the pickup info card. */
  tint: string;
  primary: string;
};

/** The app's own brown and gold look, used for the whole network. */
const DEFAULT_BRAND: Brand = {
  headerFrom: colors.brownLight,
  headerTo: colors.brownDark,
  navFrom: colors.navLight,
  navTo: colors.navDark,
  navBorder: colors.navBorder,
  cameraFrom: "#6E4C37",
  cameraTo: "#3B281E",
  onHeader: colors.white,
  accent: colors.gold,
  accentMuted: colors.goldMuted,
  tint: colors.chip,
  primary: colors.brownLight,
};

/** Builds every shade from an organization's two colors. */
export function brandFrom(primary: string | null, secondary: string | null): Brand {
  if (!primary && !secondary) return DEFAULT_BRAND;
  const p = primary ?? DEFAULT_BRAND.primary;
  const s = secondary ?? DEFAULT_BRAND.accent;
  return {
    headerFrom: p,
    headerTo: darken(p, 0.3),
    navFrom: darken(p, 0.25),
    navTo: darken(p, 0.45),
    navBorder: mix(p, s, 0.4),
    cameraFrom: lighten(p, 0.1),
    cameraTo: darken(p, 0.35),
    // Picked from the lightest part of the header, so it's readable everywhere.
    onHeader: textColorOn(p),
    accent: s,
    accentMuted: darken(s, 0.2),
    tint: lighten(p, 0.88),
    primary: p,
  };
}

/** The look of the chosen organization, or the app's own look for the network. */
export function useBrand() {
  const { current } = useOrganization();
  return useMemo(
    () => brandFrom(current.primaryColor ?? null, current.secondaryColor ?? null),
    [current.primaryColor, current.secondaryColor],
  );
}
