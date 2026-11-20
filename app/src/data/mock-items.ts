import type { ImageProps } from "expo-image";

export type ItemStatus = "fundet" | "tabt";

export type Item = {
  id: string;
  status: ItemStatus;
  title: string;
  description: string;
  location: string;
  /** Display string for now; becomes a real date once there's a backend. */
  date: string;
  category: string;
  /** A `require(...)` or `{ uri }`; shows a placeholder when missing. */
  image?: ImageProps["source"];
  /** Where it was found or lost, when known. */
  coords?: { latitude: number; longitude: number };
};

// Placeholder data until the backend exists.
export const MOCK_ITEMS: Item[] = [
  {
    id: "1",
    coords: { latitude: 56.1535, longitude: 10.2141 },
    status: "fundet",
    title: "Brun læderpung",
    description: "Fundet ved caféområdet tæt på hovedindgangen",
    location: "Dokk1, Aarhus",
    date: "I dag, 10.42",
    category: "Pung",
  },
  {
    id: "2",
    status: "tabt",
    title: "Hvidt etui til høretelefoner",
    description: "Lille hvidt opladningsetui. Sidst set ved Dokk1.",
    location: "Frederiks Allé, Aarhus",
    date: "I går, 17.20",
    category: "Elektronik",
  },
  {
    id: "3",
    coords: { latitude: 56.1497, longitude: 10.2045 },
    status: "fundet",
    title: "Sort kortholder",
    description: "Lille kortholder med initialerne MK",
    location: "Banegårdspladsen",
    date: "24. okt.",
    category: "Pung",
  },
];
