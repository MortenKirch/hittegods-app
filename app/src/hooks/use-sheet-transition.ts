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

const ENTER_MS = 340;
const LEAVE_MS = 220;

export function useSheetTransition() {
  const { height } = useWindowDimensions();
  const offset = useSharedValue(height);
  const leaving = useRef(false);

  useFocusEffect(
    useCallback(() => {
      leaving.current = false;
      offset.set(
        withTiming(0, { duration: ENTER_MS, easing: Easing.out(Easing.cubic) }),
      );
    }, [offset]),
  );

  const style = useAnimatedStyle(() => ({
    transform: [{ translateY: offset.get() }],
  }));

  const leave = useCallback(
    (then: () => void) => {
      if (leaving.current) return;
      leaving.current = true;
      offset.set(
        withTiming(
          height,
          { duration: LEAVE_MS, easing: Easing.in(Easing.cubic) },
          (finished) => {
            if (finished) scheduleOnRN(then);
          },
        ),
      );
    },
    [offset, height],
  );

  return { style, leave };
}
