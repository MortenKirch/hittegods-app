import type { ImageProps } from "expo-image";

import { formatDate } from "@/lib/utils";

export type ItemStatus = "fundet" | "tabt";

export type Item = {
  id: string;
  status: ItemStatus;
  title: string;
  description: string;
  location: string;
  date: string;
  category: string;
  image?: ImageProps["source"];
  coords?: { latitude: number; longitude: number };
  organizationId?: string;
};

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
  createdInOrganizationId: string | null;
};

export type ApiItemPage = {
  items: ApiItem[];
  total: number;
};

export type ItemListQuery = {
  type?: "lost" | "found";
  search?: string;
  sort?: "newest" | "oldest";
  from?: string;
  to?: string;
  regions?: string[];
  cities?: string[];
  organization?: string;
  mine?: boolean;
};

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
  for (const region of query.regions ?? []) params.append("region", region);
  for (const city of query.cities ?? []) params.append("city", city);
  if (query.organization) params.set("organization", query.organization);
  return `${query.mine ? "/me/items" : "/items"}?${params}`;
}

export type FilterOption = {
  name: string;
  count: number;
  postalCodes?: string[];
};

export type FilterOptions = { regions: FilterOption[]; cities: FilterOption[] };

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
