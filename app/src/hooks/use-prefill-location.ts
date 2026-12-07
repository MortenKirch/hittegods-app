import * as Location from "expo-location";
import { useCallback, useEffect, useState } from "react";
import { Linking } from "react-native";

import {
  useCreateItemDraft,
  type CreateItemDraft,
} from "@/context/create-item-draft";

type Mode = "fill-empty" | "overwrite";
type AddressFields = Pick<
  CreateItemDraft,
  "address" | "region" | "postalCode" | "city"
>;
type LookupResult = {
  coords: NonNullable<CreateItemDraft["coords"]>;
  fields: AddressFields;
};

async function ensurePermission(explicit: boolean) {
  let permission = await Location.getForegroundPermissionsAsync();
  if (!permission.granted && permission.canAskAgain) {
    permission = await Location.requestForegroundPermissionsAsync();
  }
  if (!permission.granted && explicit && !permission.canAskAgain) {
    Linking.openSettings();
  }
  return permission.granted;
}

async function lookupPlace(): Promise<LookupResult> {
  const { coords } = await Location.getCurrentPositionAsync({
    accuracy: Location.Accuracy.Balanced,
  });
  const [place] = await Location.reverseGeocodeAsync(coords);
  return {
    coords: { latitude: coords.latitude, longitude: coords.longitude },
    fields: {
      address:
        [place?.street, place?.streetNumber].filter(Boolean).join(" ") ||
        place?.name ||
        "",
      region: place?.region?.replace(/^Region\s+/i, "") ?? "",
      postalCode: place?.postalCode ?? "",
      city: place?.city ?? "",
    },
  };
}

export async function addressToCoords(
  fields: AddressFields,
): Promise<CreateItemDraft["coords"]> {
  const address = [
    fields.address,
    `${fields.postalCode} ${fields.city}`,
    "Danmark",
  ]
    .map((part) => part.trim())
    .filter(Boolean)
    .join(", ");
  try {
    const [match] = await Location.geocodeAsync(address);
    return match
      ? { latitude: match.latitude, longitude: match.longitude }
      : null;
  } catch {
    return null;
  }
}

export function usePrefillLocation() {
  const { updateDraft } = useCreateItemDraft();
  const [locating, setLocating] = useState(false);

  const apply = useCallback(
    ({ coords, fields }: LookupResult, mode: Mode) =>
      updateDraft((d) => {
        const keys = ["address", "region", "postalCode", "city"] as const;
        const keep = (key: keyof AddressFields) =>
          mode === "fill-empty" && d[key].trim() !== "";
        const next = Object.fromEntries(
          keys.map((key) => [key, keep(key) ? d[key] : fields[key]]),
        ) as AddressFields;
        if (keys.some(keep)) return next;
        return { ...next, coords, coordsExact: true };
      }),
    [updateDraft],
  );

  useEffect(() => {
    let cancelled = false;
    ensurePermission(false).then(async (granted) => {
      if (!granted || cancelled) return;
      setLocating(true);
      try {
        const result = await lookupPlace();
        if (!cancelled) apply(result, "fill-empty");
      } catch {
      } finally {
        if (!cancelled) setLocating(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [apply]);

  const locate = async () => {
    if (!(await ensurePermission(true))) return;
    setLocating(true);
    try {
      apply(await lookupPlace(), "overwrite");
    } catch {
    } finally {
      setLocating(false);
    }
  };

  return { locating, locate };
}
