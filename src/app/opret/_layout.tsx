import { Stack, useGlobalSearchParams } from "expo-router";

import { CreateItemDraftProvider } from "@/context/create-item-draft";
import type { ItemStatus } from "@/data/mock-items";

function parseStatus(value: unknown): ItemStatus | null {
  return value === "tabt" || value === "fundet" ? value : null;
}

/**
 * The "Opret genstand" flow. Opened from the camera button in the tab bar,
 * or from "Opret tabt"/"Opret fundet" with `?status=` to preselect the type.
 */
export default function CreateItemLayout() {
  const { status } = useGlobalSearchParams<{ status?: string }>();

  return (
    // Only read on mount: later steps change the status in the draft.
    <CreateItemDraftProvider initialStatus={parseStatus(status)}>
      <Stack screenOptions={{ headerShown: false }} />
    </CreateItemDraftProvider>
  );
}
