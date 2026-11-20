import {
  CameraView,
  useCameraPermissions,
  type FlashMode,
  type CameraType,
} from "expo-camera";
import * as ImagePicker from "expo-image-picker";
import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import {
  LayoutGrid,
  RotateCw,
  X,
  Zap,
  ZapOff,
  type LucideIcon,
} from "lucide-react-native";
import { useRef, useState } from "react";
import {
  Linking,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { colors, fonts } from "@/constants/theme";
import { useCreateItemDraft } from "@/context/create-item-draft";

const ULTRA_WIDE_LENS = "AVCaptureDeviceTypeBuiltInUltraWideCamera";

/**
 * `CameraView`'s `zoom` is 0–1 of the device's zoom range, not a zoom
 * factor, so "2×" is approximate.
 * TODO: tune on a real device.
 */
const ZOOM_2X = Platform.OS === "ios" ? 0.2 : 0.1;

type ZoomPreset = "0.5" | "1" | "2";

const FLASH_ORDER: FlashMode[] = ["off", "auto", "on"];
const FLASH_ICON: Record<string, LucideIcon> = {
  off: ZapOff,
  auto: Zap,
  on: Zap,
};
const FLASH_LABEL: Record<string, string> = {
  off: "Blitz fra",
  auto: "Blitz automatisk",
  on: "Blitz til",
};

function close() {
  if (router.canGoBack()) router.back();
  else router.replace("/");
}

export default function CameraScreen() {
  const insets = useSafeAreaInsets();
  const { setPhotoUri } = useCreateItemDraft();
  const [permission, requestPermission] = useCameraPermissions();

  const camera = useRef<CameraView>(null);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [facing, setFacing] = useState<CameraType>("back");
  const [flash, setFlash] = useState<FlashMode>("off");
  const [zoom, setZoom] = useState<ZoomPreset>("1");
  const [hasUltraWide, setHasUltraWide] = useState(false);

  const choosePhoto = (uri: string) => {
    setPhotoUri(uri);
    router.push("/opret/billede");
  };

  const takePicture = async () => {
    if (!camera.current || !ready || busy) return;
    setBusy(true);
    try {
      const photo = await camera.current.takePictureAsync({ quality: 0.8 });
      if (photo?.uri) choosePhoto(photo.uri);
    } finally {
      setBusy(false);
    }
  };

  const pickFromLibrary = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      quality: 0.8,
    });
    if (!result.canceled && result.assets[0]) choosePhoto(result.assets[0].uri);
  };

  const skip = () => {
    setPhotoUri(null);
    router.push("/opret/detaljer");
  };

  const cycleFlash = () =>
    setFlash(
      (f) => FLASH_ORDER[(FLASH_ORDER.indexOf(f) + 1) % FLASH_ORDER.length],
    );

  const flipCamera = () => {
    setFacing((f) => (f === "back" ? "front" : "back"));
    setZoom("1");
  };

  const zoomPresets: ZoomPreset[] =
    hasUltraWide && facing === "back" ? ["0.5", "1", "2"] : ["1", "2"];
  const FlashIcon = FLASH_ICON[flash];

  const topBar = (
    <View style={[styles.topBar, { paddingTop: insets.top + 8 }]}>
      <RoundButton onPress={close} label="Luk">
        <X size={22} color={colors.white} strokeWidth={2} />
      </RoundButton>
      {permission?.granted ? (
        <Pressable
          onPress={cycleFlash}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel={FLASH_LABEL[flash]}
          style={styles.flash}
        >
          <FlashIcon
            size={22}
            color={flash === "off" ? colors.white : colors.gold}
            strokeWidth={2}
          />
          {flash === "auto" && <Text style={styles.flashAuto}>A</Text>}
        </Pressable>
      ) : (
        <View />
      )}
      <Pressable onPress={skip} hitSlop={12} accessibilityRole="button">
        <Text style={styles.skip}>Spring over</Text>
      </Pressable>
    </View>
  );

  if (!permission?.granted) {
    const blocked = permission && !permission.canAskAgain;
    return (
      <View style={styles.screen}>
        <StatusBar style="light" />
        {topBar}
        <View style={styles.permission}>
          <Text style={styles.permissionTitle}>Kameraadgang</Text>
          <Text style={styles.permissionText}>
            Giv adgang til kameraet, så du kan tage et billede af genstanden.
          </Text>
          <Pressable
            onPress={blocked ? () => Linking.openSettings() : requestPermission}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.permissionButton,
              pressed && styles.pressed,
            ]}
          >
            <Text style={styles.permissionButtonText}>
              {blocked ? "Åbn indstillinger" : "Giv adgang"}
            </Text>
          </Pressable>
          <Pressable onPress={pickFromLibrary} hitSlop={8}>
            <Text style={styles.permissionLink}>
              Vælg fra billeder i stedet
            </Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <StatusBar style="light" />
      <CameraView
        ref={camera}
        style={StyleSheet.absoluteFill}
        facing={facing}
        flash={flash}
        zoom={zoom === "2" ? ZOOM_2X : 0}
        selectedLens={zoom === "0.5" ? ULTRA_WIDE_LENS : undefined}
        onCameraReady={() => setReady(true)}
        onAvailableLensesChanged={({ lenses }) =>
          setHasUltraWide(lenses.some((l) => l.deviceType === ULTRA_WIDE_LENS))
        }
      />

      {topBar}

      <View style={styles.frame} pointerEvents="none">
        <View style={[styles.corner, styles.cornerTL]} />
        <View style={[styles.corner, styles.cornerTR]} />
        <View style={[styles.corner, styles.cornerBL]} />
        <View style={[styles.corner, styles.cornerBR]} />
      </View>

      <View style={[styles.bottom, { paddingBottom: insets.bottom + 24 }]}>
        <View role="radiogroup" style={styles.zoomRow}>
          {zoomPresets.map((z) => {
            const selected = z === zoom;
            return (
              <Pressable
                key={z}
                onPress={() => setZoom(z)}
                role="radio"
                aria-checked={selected}
                accessibilityLabel={`Zoom ${z}x`}
                style={[styles.zoomButton, selected && styles.zoomSelected]}
              >
                <Text
                  style={[styles.zoomText, selected && styles.zoomTextSelected]}
                >
                  {selected ? `${z}×` : z}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.controls}>
          <RoundButton
            onPress={pickFromLibrary}
            label="Vælg fra billeder"
            size={48}
          >
            <LayoutGrid size={22} color={colors.white} strokeWidth={2} />
          </RoundButton>

          <Pressable
            onPress={takePicture}
            disabled={!ready || busy}
            accessibilityRole="button"
            accessibilityLabel="Tag billede"
            style={({ pressed }) => [
              styles.shutter,
              (pressed || busy) && styles.shutterPressed,
            ]}
          >
            <View style={styles.shutterInner} />
          </Pressable>

          <RoundButton onPress={flipCamera} label="Vend kamera" size={48}>
            <RotateCw size={22} color={colors.white} strokeWidth={2} />
          </RoundButton>
        </View>
      </View>
    </View>
  );
}

function RoundButton({
  onPress,
  label,
  size = 40,
  children,
}: {
  onPress: () => void;
  label: string;
  size?: number;
  children: React.ReactNode;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [
        styles.round,
        { width: size, height: size, borderRadius: size / 2 },
        pressed && styles.pressed,
      ]}
    >
      {children}
    </Pressable>
  );
}

const CORNER = 28;
const CORNER_WIDTH = 2;

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.camera,
  },
  topBar: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    zIndex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
  },
  round: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255, 255, 255, 0.12)",
  },
  flash: {
    flexDirection: "row",
    alignItems: "flex-end",
  },
  flashAuto: {
    marginLeft: -2,
    fontFamily: fonts.sansBold,
    fontSize: 10,
    color: colors.gold,
  },
  skip: {
    fontFamily: fonts.sansMedium,
    fontSize: 14,
    color: colors.white,
  },
  frame: {
    position: "absolute",
    top: "25%",
    bottom: "34%",
    left: 48,
    right: 48,
  },
  corner: {
    position: "absolute",
    width: CORNER,
    height: CORNER,
    borderColor: colors.white,
  },
  cornerTL: {
    top: 0,
    left: 0,
    borderTopWidth: CORNER_WIDTH,
    borderLeftWidth: CORNER_WIDTH,
    borderTopLeftRadius: 6,
  },
  cornerTR: {
    top: 0,
    right: 0,
    borderTopWidth: CORNER_WIDTH,
    borderRightWidth: CORNER_WIDTH,
    borderTopRightRadius: 6,
  },
  cornerBL: {
    bottom: 0,
    left: 0,
    borderBottomWidth: CORNER_WIDTH,
    borderLeftWidth: CORNER_WIDTH,
    borderBottomLeftRadius: 6,
  },
  cornerBR: {
    bottom: 0,
    right: 0,
    borderBottomWidth: CORNER_WIDTH,
    borderRightWidth: CORNER_WIDTH,
    borderBottomRightRadius: 6,
  },
  bottom: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: "center",
    gap: 28,
  },
  zoomRow: {
    flexDirection: "row",
    gap: 6,
    padding: 4,
    borderRadius: 999,
    backgroundColor: "rgba(0, 0, 0, 0.35)",
  },
  zoomButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
  },
  zoomSelected: {
    backgroundColor: colors.gold,
  },
  zoomText: {
    fontFamily: fonts.sansSemiBold,
    fontSize: 11,
    color: colors.white,
  },
  zoomTextSelected: {
    color: colors.ink,
  },
  controls: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    alignSelf: "stretch",
    paddingHorizontal: 40,
  },
  shutter: {
    width: 78,
    height: 78,
    borderRadius: 39,
    padding: 5,
    borderWidth: 3,
    borderColor: colors.white,
  },
  shutterPressed: {
    transform: [{ scale: 0.94 }],
  },
  shutterInner: {
    flex: 1,
    borderRadius: 999,
    backgroundColor: colors.white,
  },
  pressed: {
    opacity: 0.7,
  },
  permission: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 14,
    paddingHorizontal: 32,
  },
  permissionTitle: {
    fontFamily: fonts.serif,
    fontSize: 28,
    color: colors.white,
  },
  permissionText: {
    textAlign: "center",
    fontFamily: fonts.sans,
    fontSize: 15,
    lineHeight: 21,
    color: colors.navInactive,
  },
  permissionButton: {
    marginTop: 8,
    height: 46,
    paddingHorizontal: 28,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 12,
    backgroundColor: colors.gold,
  },
  permissionButtonText: {
    fontFamily: fonts.sansSemiBold,
    fontSize: 16,
    color: colors.ink,
  },
  permissionLink: {
    fontFamily: fonts.sansMedium,
    fontSize: 14,
    color: colors.white,
    textDecorationLine: "underline",
  },
});
