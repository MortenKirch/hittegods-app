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

export function useScrollToFocusedField(labelSpace = 36) {
  const scrollRef = useRef<ScrollViewInstance>(null);
  const positions = useRef(new Map<string, number>());
  const focused = useRef<string | null>(null);

  const scrollToFocused = () => {
    if (!focused.current) return;
    const y = positions.current.get(focused.current);
    if (y == null) return;
    requestAnimationFrame(() =>
      scrollRef.current?.scrollTo({
        y: Math.max(0, y - labelSpace),
        animated: true,
      }),
    );
  };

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
      if (Keyboard.isVisible()) scrollToFocused();
    },
  };
}
