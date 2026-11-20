import { useEffect, useState, type ReactNode } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  View,
  useWindowDimensions,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import {
  GestureDetector,
  GestureHandlerRootView,
  usePanGesture,
} from "react-native-gesture-handler";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { scheduleOnRN } from "react-native-worklets";

import { colors } from "@/constants/theme";

type Props = {
  visible: boolean;
  /** Called on backdrop press and Android back button. */
  onClose: () => void;
  /** Normal slides up from the bottom; reversed slides down from the top. */
  reversed?: boolean;
  /** Grab handle. Defaults to shown for normal, hidden for reversed. */
  showHandle?: boolean;
  dismissOnBackdropPress?: boolean;
  /** Drag the sheet toward its edge (down, or up when reversed) to close. */
  swipeToClose?: boolean;
  /** Move the sheet up above the keyboard (for sheets with text fields). */
  avoidKeyboard?: boolean;
  /** Extra styles for the sheet surface (padding, background, …). */
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
};

const DURATION = 280;
const CORNER_RADIUS = 28;
/** Close when dragged past this share of the sheet's height… */
const CLOSE_DISTANCE_RATIO = 0.3;
/** …or when flicked faster than this (points per second). */
const CLOSE_VELOCITY = 800;

export function PopupSheet({
  visible,
  onClose,
  reversed = false,
  showHandle = !reversed,
  dismissOnBackdropPress = true,
  swipeToClose = true,
  avoidKeyboard = false,
  style,
  children,
}: Props) {
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();

  // Stay mounted while the close animation runs.
  const [mounted, setMounted] = useState(visible);
  if (visible && !mounted) setMounted(true);

  const progress = useSharedValue(0);
  const sheetHeight = useSharedValue(windowHeight);
  /** How far the sheet is dragged toward its closing edge (always >= 0). */
  const drag = useSharedValue(0);
  const direction = reversed ? -1 : 1;

  useEffect(() => {
    if (!mounted) return;
    if (visible) {
      drag.set(0);
      progress.set(
        withTiming(1, { duration: DURATION, easing: Easing.out(Easing.cubic) }),
      );
    } else {
      progress.set(
        withTiming(
          0,
          { duration: DURATION, easing: Easing.in(Easing.cubic) },
          (finished) => {
            if (finished) scheduleOnRN(setMounted, false);
          },
        ),
      );
    }
  }, [visible, mounted, progress, drag]);

  const pan = usePanGesture({
    enabled: swipeToClose,
    // Only claim vertical drags so taps and horizontal content still work.
    activeOffsetY: [-10, 10],
    failOffsetX: [-20, 20],
    onUpdate: (e) => {
      const d = e.translationY * direction;
      // Resist dragging the "wrong" way.
      drag.set(d > 0 ? d : d / 5);
    },
    onDeactivate: (e) => {
      const d = e.translationY * direction;
      const v = e.velocityY * direction;
      if (d > sheetHeight.get() * CLOSE_DISTANCE_RATIO || v > CLOSE_VELOCITY) {
        scheduleOnRN(onClose);
      } else {
        drag.set(withSpring(0, { damping: 20, stiffness: 220 }));
      }
    },
  });

  const backdropStyle = useAnimatedStyle(() => {
    const dragFade = 1 - Math.max(0, drag.get()) / (sheetHeight.get() + 24);
    return { opacity: progress.get() * dragFade };
  });

  const sheetStyle = useAnimatedStyle(() => {
    // Animate from wherever the sheet was dragged to fully off-screen.
    const offscreen = sheetHeight.get() + 24;
    const d = drag.get();
    const offset = d + (1 - progress.get()) * (offscreen - d);
    return { transform: [{ translateY: offset * direction }] };
  });

  const handle = showHandle && (
    <View
      style={[
        styles.handle,
        reversed ? styles.handleBelow : styles.handleAbove,
      ]}
    />
  );

  return (
    <Modal
      visible={mounted}
      transparent
      animationType="none"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}
    >
      <GestureHandlerRootView style={styles.root}>
        <KeyboardAvoidingView
          enabled={avoidKeyboard}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={[
            styles.root,
            { justifyContent: reversed ? "flex-start" : "flex-end" },
          ]}
        >
          <Animated.View style={[styles.backdrop, backdropStyle]}>
            <Pressable
              style={StyleSheet.absoluteFill}
              onPress={dismissOnBackdropPress ? onClose : undefined}
              accessibilityLabel="Luk"
            />
          </Animated.View>

          <GestureDetector gesture={pan}>
            <Animated.View
              accessibilityViewIsModal
              onLayout={(e) => sheetHeight.set(e.nativeEvent.layout.height)}
              style={[
                styles.sheet,
                reversed ? styles.sheetTop : styles.sheetBottom,
                {
                  maxHeight:
                    windowHeight - (reversed ? insets.bottom : insets.top) - 24,
                  paddingTop: reversed ? insets.top + 24 : showHandle ? 12 : 28,
                  paddingBottom: reversed
                    ? showHandle
                      ? 12
                      : 28
                    : insets.bottom + 28,
                },
                style,
                sheetStyle,
              ]}
            >
              {!reversed && handle}
              {children}
              {reversed && handle}
            </Animated.View>
          </GestureDetector>
        </KeyboardAvoidingView>
      </GestureHandlerRootView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(20, 12, 8, 0.55)",
  },
  sheet: {
    paddingHorizontal: 24,
    backgroundColor: colors.cream,
    boxShadow: "0 0 24px rgba(0, 0, 0, 0.25)",
  },
  sheetBottom: {
    borderTopLeftRadius: CORNER_RADIUS,
    borderTopRightRadius: CORNER_RADIUS,
  },
  sheetTop: {
    borderBottomLeftRadius: CORNER_RADIUS,
    borderBottomRightRadius: CORNER_RADIUS,
  },
  handle: {
    alignSelf: "center",
    width: 48,
    height: 5,
    borderRadius: 3,
    backgroundColor: colors.handle,
  },
  handleAbove: {
    marginBottom: 20,
  },
  handleBelow: {
    marginTop: 20,
  },
});
