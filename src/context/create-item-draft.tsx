import { createContext, use, useState, type ReactNode } from "react";

import type { ItemStatus } from "@/data/mock-items";

/** The item being created across the "Opret genstand" steps. */
export type CreateItemDraft = {
  photoUri: string | null;
  status: ItemStatus | null;
  title: string;
  category: string | null;
  /** Optional distinguishing features ("kendetegn"). */
  description: string;
};

const EMPTY_DRAFT: CreateItemDraft = {
  photoUri: null,
  status: null,
  title: "",
  category: null,
  description: "",
};

type CreateItemDraftContextValue = {
  draft: CreateItemDraft;
  updateDraft: (patch: Partial<CreateItemDraft>) => void;
  setPhotoUri: (uri: string | null) => void;
};

const CreateItemDraftContext =
  createContext<CreateItemDraftContextValue | null>(null);

export function CreateItemDraftProvider({ children }: { children: ReactNode }) {
  const [draft, setDraft] = useState(EMPTY_DRAFT);
  const updateDraft = (patch: Partial<CreateItemDraft>) =>
    setDraft((d) => ({ ...d, ...patch }));
  const setPhotoUri = (photoUri: string | null) => updateDraft({ photoUri });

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
