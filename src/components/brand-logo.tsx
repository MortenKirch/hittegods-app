import { Image } from "expo-image";

type Props = {
  size?: number;
};

export function BrandLogo({ size = 48 }: Props) {
  return (
    <Image
      source={require("@/assets/images/hittegods-logo.png")}
      style={{ width: size, height: size }}
      contentFit="contain"
      accessibilityLabel="Greydot Hittegodscentralen"
    />
  );
}
