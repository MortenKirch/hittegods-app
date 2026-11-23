import { useFocusEffect } from "expo-router";
import { useCallback, useRef } from "react";
import { useWindowDimensions } from "react-native";
import {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

/** How long the card takes to slide up and down. */
const ENTER_MS = 340;
const LEAVE_MS = 220;

/**
 * The cream card on the welcome, login and sign-up screens: it slides up when
 * the screen is shown, and `leave` slides it down before moving on.
 *
 *   const sheet = useSheetTransition();
 *   <Animated.View style={sheet.style}>…</Animated.View>
 *   onPress={() => sheet.leave(() => router.push("/opret-konto"))}
 */
export function useSheetTransition() {
  const { height } = useWindowDimensions();
  // How far down the card is pushed: the screen's height = out of sight, 0 = in place.
  const offset = useSharedValue(height);
  // Stops a double tap from navigating twice while the card slides down.
  const leaving = useRef(false);

  // Every time the screen is shown, also when coming back to it (e.g. back
  // from "Opret konto" to "Log ind", where the card had slid down).
  useFocusEffect(
    useCallback(() => {
      leaving.current = false;
      offset.set(withTiming(0, { duration: ENTER_MS, easing: Easing.out(Easing.cubic) }));
    }, [offset]),
  );

  const style = useAnimatedStyle(() => ({
    transform: [{ translateY: offset.get() }],
  }));

  /** Slides the card down, then calls `then` (e.g. to open the next screen). */
  const leave = useCallback(
    (then: () => void) => {
      if (leaving.current) return;
      leaving.current = true;
      offset.set(
        withTiming(height, { duration: LEAVE_MS, easing: Easing.in(Easing.cubic) }, (finished) => {
          // The animation runs on its own thread; scheduleOnRN calls back into the app.
          if (finished) scheduleOnRN(then);
        }),
      );
    },
    [offset, height],
  );

  return { style, leave };
}
