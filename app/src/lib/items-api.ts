import type { ImageProps } from "expo-image";

import { formatDate } from "@/lib/utils";

// --- The app's own item --------------------------------------------------------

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

// --- The item as the backend sends it, and turning it into an Item ------------

/** One item as the backend's GET /items sends it. */
export type ApiItem = {
  id: string;
  type: "lost" | "found";
  title: string;
  description: string | null;
  address: string | null;
  city: string | null;
  latitude: number | null;
  longitude: number | null;
  occurredAt: string;
  createdAt: string;
  categoryName: string | null;
  imageUrl: string | null;
  /** The organization it was created in (only visible to its members), or null. */
  createdInOrganizationId: string | null;
};

/** What GET /items answers with: one page, and how many match in total. */
export type ApiItemPage = {
  items: ApiItem[];
  total: number;
};

export type ItemListQuery = {
  type?: "lost" | "found";
  search?: string;
  sort?: "newest" | "oldest";
  /** Only items lost or found in this period (ISO strings). */
  from?: string;
  to?: string;
  regions?: string[];
  cities?: string[];
  /** Only items inside this organization's area. */
  organization?: string;
  /** Only the logged-in user's own items ("Mine opslag"). */
  mine?: boolean;
};

/** Builds "/items?type=lost&search=pung&region=Midtjylland&limit=10&offset=20". */
export function itemsPath(query: ItemListQuery, limit: number, offset: number) {
  const params = new URLSearchParams({
    limit: String(limit),
    offset: String(offset),
  });
  if (query.type) params.set("type", query.type);
  if (query.search?.trim()) params.set("search", query.search.trim());
  if (query.sort === "oldest") params.set("sort", "oldest");
  if (query.from) params.set("from", query.from);
  if (query.to) params.set("to", query.to);
  // A list is sent by repeating the name: region=Midtjylland&region=Hovedstaden
  for (const region of query.regions ?? []) params.append("region", region);
  for (const city of query.cities ?? []) params.append("city", city);
  if (query.organization) params.set("organization", query.organization);
  return `${query.mine ? "/me/items" : "/items"}?${params}`;
}

/** One region or city on the "Filtre" screen, with how many items are in it. */
export type FilterOption = { name: string; count: number; postalCodes?: string[] };

/** What GET /items/filters answers with. */
export type FilterOptions = { regions: FilterOption[]; cities: FilterOption[] };

/** Turns the backend's item into the Item the cards and detail screen use. */
export function toItem(api: ApiItem): Item {
  return {
    id: api.id,
    status: api.type === "found" ? "fundet" : "tabt",
    title: api.title,
    description: api.description ?? "",
    location:
      [api.address, api.city].filter(Boolean).join(", ") || "Ukendt sted",
    date: formatDate(api.occurredAt),
    category: api.categoryName ?? "Andet",
    image: api.imageUrl ? { uri: api.imageUrl } : undefined,
    organizationId: api.createdInOrganizationId ?? undefined,
    coords:
      api.latitude != null && api.longitude != null
        ? { latitude: api.latitude, longitude: api.longitude }
        : undefined,
  };
}
