import { Stack, useGlobalSearchParams } from "expo-router";

import { CreateItemDraftProvider } from "@/context/create-item-draft";
import type { ItemStatus } from "@/lib/items-api";

function parseStatus(value: unknown): ItemStatus | null {
  return value === "tabt" || value === "fundet" ? value : null;
}

export default function CreateItemLayout() {
  const { status } = useGlobalSearchParams<{ status?: string }>();

  return (
    <CreateItemDraftProvider initialStatus={parseStatus(status)}>
      <Stack screenOptions={{ headerShown: false }} />
    </CreateItemDraftProvider>
  );
}
