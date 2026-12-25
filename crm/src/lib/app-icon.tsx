import { ImageResponse } from "next/og";

import { AppLogo } from "@/components/app-logo";

/** `scale` é quanto do quadrado o símbolo ocupa. */
export function createAppIcon(size: number, scale = 0.72) {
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
      <AppLogo width={logoSize} height={logoSize} />
    </div>,
    { width: size, height: size },
  );
}
