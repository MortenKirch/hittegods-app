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

/** Asks for permission if it hasn't been answered yet. */
async function ensurePermission(explicit: boolean) {
  let permission = await Location.getForegroundPermissionsAsync();
  if (!permission.granted && permission.canAskAgain) {
    permission = await Location.requestForegroundPermissionsAsync();
  }
  // Only send people to Settings when they tapped the button themselves.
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

/**
 * Looks up roughly where a typed address is, e.g. for the map on the item.
 * Returns null when it can't be found (or, on Android, without permission).
 */
export async function addressToCoords(
  fields: AddressFields,
): Promise<CreateItemDraft["coords"]> {
  const address = [fields.address, `${fields.postalCode} ${fields.city}`, "Danmark"]
    .map((part) => part.trim())
    .filter(Boolean)
    .join(", ");
  try {
    const [match] = await Location.geocodeAsync(address);
    return match ? { latitude: match.latitude, longitude: match.longitude } : null;
  } catch {
    return null;
  }
}

/**
 * Asks for location permission on mount and fills the draft's empty address
 * fields from the phone's position. `locate` re-fetches and overwrites them.
 */
export function usePrefillLocation() {
  const { updateDraft } = useCreateItemDraft();
  const [locating, setLocating] = useState(false);

  const apply = useCallback(
    ({ coords, fields }: LookupResult, mode: Mode) =>
      updateDraft((d) => {
        const keys = ["address", "region", "postalCode", "city"] as const;
        // In "fill-empty" mode, fields the user already typed are kept.
        const keep = (key: keyof AddressFields) =>
          mode === "fill-empty" && d[key].trim() !== "";
        const next = Object.fromEntries(
          keys.map((key) => [key, keep(key) ? d[key] : fields[key]]),
        ) as AddressFields;

        // The phone's position only belongs to the address it was looked up
        // from. If the user had typed part of another address, don't use it.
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
        // No fix or no geocoder (e.g. web): leave fields for manual entry.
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
      // See above.
    } finally {
      setLocating(false);
    }
  };

  return { locating, locate };
}
