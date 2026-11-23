import {
  createContext,
  use,
  useCallback,
  useState,
  type ReactNode,
} from "react";

import type { ItemStatus } from "@/lib/items-api";

/** The item being created across the "Opret genstand" steps. */
export type CreateItemDraft = {
  photoUri: string | null;
  status: ItemStatus | null;
  title: string;
  /** The chosen category's id in the database, and its name for showing. */
  categoryId: number | null;
  category: string | null;
  /** Optional distinguishing features ("kendetegn"). */
  description: string;
  address: string;
  region: string;
  postalCode: string;
  city: string;
  coords: { latitude: number; longitude: number } | null;
  /**
   * True when `coords` is the phone's own position. False when it was looked
   * up from the typed address, which is only roughly right.
   */
  coordsExact: boolean;
  /** When it was found or lost, as an ISO string. */
  date: string;
};

function emptyDraft(): CreateItemDraft {
  return {
    photoUri: null,
    status: null,
    title: "",
    categoryId: null,
    category: null,
    description: "",
    address: "",
    region: "",
    postalCode: "",
    city: "",
    coords: null,
    coordsExact: false,
    date: new Date().toISOString(),
  };
}

type DraftPatch =
  | Partial<CreateItemDraft>
  | ((draft: CreateItemDraft) => Partial<CreateItemDraft>);

type CreateItemDraftContextValue = {
  draft: CreateItemDraft;
  /** Merge fields into the draft; pass a function to read the latest draft. */
  updateDraft: (patch: DraftPatch) => void;
  setPhotoUri: (uri: string | null) => void;
};

const CreateItemDraftContext =
  createContext<CreateItemDraftContextValue | null>(null);

export function CreateItemDraftProvider({
  initialStatus = null,
  children,
}: {
  /** Preselects Tabt/Fundet, e.g. from the front page buttons. */
  initialStatus?: ItemStatus | null;
  children: ReactNode;
}) {
  const [draft, setDraft] = useState(() => ({
    ...emptyDraft(),
    status: initialStatus,
  }));

  // Stable so screens can safely use it in effects.
  const updateDraft = useCallback(
    (patch: DraftPatch) =>
      setDraft((d) => ({
        ...d,
        ...(typeof patch === "function" ? patch(d) : patch),
      })),
    [],
  );
  const setPhotoUri = useCallback(
    (photoUri: string | null) => updateDraft({ photoUri }),
    [updateDraft],
  );

  return (
    <CreateItemDraftContext value={{ draft, updateDraft, setPhotoUri }}>
      {children}
    </CreateItemDraftContext>
  );
}

export function useCreateItemDraft() {
  const value = use(CreateItemDraftContext);
  if (!value) {
    throw new Error(
      "useCreateItemDraft must be used inside CreateItemDraftProvider",
    );
  }
  return value;
}
