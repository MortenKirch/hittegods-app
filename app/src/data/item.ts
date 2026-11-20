import type { ImageProps } from "expo-image";

export type ItemStatus = "fundet" | "tabt";

/** A lost or found item, as the cards and the detail screen show it. */
export type Item = {
  id: string;
  status: ItemStatus;
  title: string;
  description: string;
  location: string;
  /** Ready to show, e.g. "I dag, 10.42" or "24. okt." */
  date: string;
  category: string;
  /** A `require(...)` or `{ uri }`; shows a placeholder when missing. */
  image?: ImageProps["source"];
  /** Where it was found or lost, when known. */
  coords?: { latitude: number; longitude: number };
  /** The organization it was created in, if any. Its owners and admins can edit it. */
  organizationId?: string;
};
