import {
  createContext,
  use,
  useCallback,
  useState,
  type ReactNode,
} from "react";

import type { ItemStatus } from "@/lib/items-api";

export type CreateItemDraft = {
  photoUri: string | null;
  status: ItemStatus | null;
  title: string;
  categoryId: number | null;
  category: string | null;

  description: string;
  address: string;
  region: string;
  postalCode: string;
  city: string;
  coords: { latitude: number; longitude: number } | null;

  coordsExact: boolean;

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
  updateDraft: (patch: DraftPatch) => void;
  setPhotoUri: (uri: string | null) => void;
};

const CreateItemDraftContext =
  createContext<CreateItemDraftContextValue | null>(null);

export function CreateItemDraftProvider({
  initialStatus = null,
  children,
}: {
  initialStatus?: ItemStatus | null;
  children: ReactNode;
}) {
  const [draft, setDraft] = useState(() => ({
    ...emptyDraft(),
    status: initialStatus,
  }));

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
