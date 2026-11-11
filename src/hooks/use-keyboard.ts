import { useEffect, useRef, useState } from "react";
import {
  Keyboard,
  Platform,
  type LayoutChangeEvent,
  type ScrollViewInstance,
} from "react-native";

const SHOW_EVENT =
  Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";
const HIDE_EVENT =
  Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";

/** Whether the software keyboard is currently shown. */
export function useKeyboardVisible() {
  const [visible, setVisible] = useState(() => Keyboard.isVisible());

  useEffect(() => {
    const show = Keyboard.addListener(SHOW_EVENT, () => setVisible(true));
    const hide = Keyboard.addListener(HIDE_EVENT, () => setVisible(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  return visible;
}

/**
 * Scrolls a form's ScrollView so the focused field (and its label) sits
 * above the keyboard. Works in Expo Go, unlike react-native-keyboard-controller.
 *
 * - Put `scrollRef` on the ScrollView (a direct parent of the fields).
 * - Spread `fieldLayout(name)` on each field's outer view (for its position).
 * - Pass `fieldFocus(name)` as each TextInput's `onFocus`.
 */
export function useScrollToFocusedField(labelSpace = 36) {
  const scrollRef = useRef<ScrollViewInstance>(null);
  const positions = useRef(new Map<string, number>());
  const focused = useRef<string | null>(null);

  const scrollToFocused = () => {
    if (!focused.current) return;
    const y = positions.current.get(focused.current);
    if (y == null) return;
    // Wait a frame so KeyboardAvoidingView has resized the ScrollView.
    requestAnimationFrame(() =>
      scrollRef.current?.scrollTo({
        y: Math.max(0, y - labelSpace),
        animated: true,
      }),
    );
  };

  // Keep the listener pointing at the latest closure without re-subscribing.
  const scrollToFocusedRef = useRef(scrollToFocused);
  useEffect(() => {
    scrollToFocusedRef.current = scrollToFocused;
  });

  useEffect(() => {
    const sub = Keyboard.addListener("keyboardDidShow", () =>
      scrollToFocusedRef.current(),
    );
    return () => sub.remove();
  }, []);

  return {
    scrollRef,
    fieldLayout: (name: string) => ({
      onLayout: (e: LayoutChangeEvent) =>
        positions.current.set(name, e.nativeEvent.layout.y),
    }),
    fieldFocus: (name: string) => () => {
      focused.current = name;
      // Switching fields with the keyboard already open fires no new event.
      if (Keyboard.isVisible()) scrollToFocused();
    },
  };
}
