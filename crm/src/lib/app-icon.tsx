import { ImageResponse } from "next/og";

import { AppLogo, AppLogoSmall } from "@/components/app-logo";

/** `scale` é quanto do quadrado o símbolo ocupa. */
export function createAppIcon(size: number, scale = size <= 48 ? 0.84 : 0.72) {
  const Logo = size <= 16 ? AppLogoSmall : AppLogo;
  const logoSize = size * scale;

  return new ImageResponse(
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        width: "100%",
        height: "100%",
        background: "black",
        color: "white",
      }}
    >
      <Logo width={logoSize} height={logoSize} />
    </div>,
    { width: size, height: size },
  );
}
