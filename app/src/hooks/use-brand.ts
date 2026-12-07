import { useMemo } from "react";

import { colors } from "@/constants/theme";
import { useOrganization } from "@/context/organization";
import { darken, lighten, mix, textColorOn } from "@/lib/colors";

export type Brand = {
  headerFrom: string;
  headerTo: string;
  navFrom: string;
  navTo: string;
  navBorder: string;
  cameraFrom: string;
  cameraTo: string;
  onHeader: string;
  accent: string;
  accentMuted: string;
  tint: string;
  primary: string;
};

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

export function brandFrom(
  primary: string | null,
  secondary: string | null,
): Brand {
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
    onHeader: textColorOn(p),
    accent: s,
    accentMuted: darken(s, 0.2),
    tint: lighten(p, 0.88),
    primary: p,
  };
}

export function useBrand() {
  const { current } = useOrganization();
  return useMemo(
    () =>
      brandFrom(current.primaryColor ?? null, current.secondaryColor ?? null),
    [current.primaryColor, current.secondaryColor],
  );
}
