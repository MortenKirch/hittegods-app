import type { Item } from "@/data/item";
import { formatDate } from "@/lib/utils";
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
};

/** Builds "/items?type=lost&search=pung&limit=10&offset=20". */
export function itemsPath(query: ItemListQuery, limit: number, offset: number) {
  const params = new URLSearchParams({
    limit: String(limit),
    offset: String(offset),
  });
  if (query.type) params.set("type", query.type);
  if (query.search?.trim()) params.set("search", query.search.trim());
  if (query.sort === "oldest") params.set("sort", "oldest");
  return `/items?${params}`;
}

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
    coords:
      api.latitude != null && api.longitude != null
        ? { latitude: api.latitude, longitude: api.longitude }
        : undefined,
  };
}
