import { Stack } from "expo-router";

import { CreateItemDraftProvider } from "@/context/create-item-draft";

/** The "Opret genstand" flow, opened from the camera button in the tab bar. */
export default function CreateItemLayout() {
  return (
    <CreateItemDraftProvider>
      <Stack screenOptions={{ headerShown: false }} />
    </CreateItemDraftProvider>
  );
}
