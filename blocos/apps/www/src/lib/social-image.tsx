import { Children, cloneElement, isValidElement, type CSSProperties, type ReactNode } from "react";
import { ImageResponse } from "next/og";

import { getLogoDataUrl } from "@/lib/logo";
import { site } from "@/lib/site";

const layoutSize = { width: 1200, height: 630 };

const gridHeight = 246 + 16 + 230;
const gridInset = (layoutSize.height - 96 - gridHeight) / 2;

const colors = {
  background: "#f5f5f7",
  preview: "#e5e5e8",
  foreground: "#292929",
  muted: "#737373",
  border: "#d4d4d8",
};

const cardStyle: CSSProperties = {
  display: "flex",
  flexDirection: "column",
  width: "100%",
  padding: 20,
  gap: 16,
  border: `1px solid ${colors.border}`,
  borderRadius: 14,
  background: "white",
};

function PreviewTile({ children, style }: { children: ReactNode; style?: CSSProperties }) {
  return (
    <div style={{ display: "flex", alignItems: "center", padding: 20, background: colors.preview, ...style }}>
      {children}
    </div>
  );
}

function RevenuePreview() {
  return (
    <div style={cardStyle}>
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            width: 28,
            height: 28,
            borderRadius: 8,
            border: "1px solid #e5e5e5",
            background: "#f5f5f5",
            color: colors.muted,
            fontSize: 13,
          }}
        >
          R$
        </div>
        <div style={{ display: "flex", fontSize: 14, color: colors.muted }}>Receita total</div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ fontSize: 29, letterSpacing: -1 }}>R$ 1.250,00</span>
          <span
            style={{
              display: "flex",
              padding: "4px 7px",
              borderRadius: 20,
              background: "#171717",
              color: "white",
              fontSize: 11,
            }}
          >
            +12,5%
          </span>
        </div>
        <div style={{ display: "flex", fontSize: 12, color: colors.muted }}>Visitantes nos últimos 6 meses</div>
      </div>
    </div>
  );
}

function GoalPreview() {
  return (
    <div style={cardStyle}>
      <div style={{ display: "flex", fontSize: 16 }}>Meta mensal de propostas</div>
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div style={{ display: "flex", height: 36, alignItems: "flex-end", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "flex-end", gap: 6 }}>
            <span style={{ fontSize: 30, lineHeight: 1 }}>12</span>
            <span style={{ fontSize: 14, lineHeight: 1, marginBottom: 2, color: colors.muted }}>enviadas</span>
          </div>
          <span style={{ fontSize: 12, lineHeight: 1, marginBottom: 2, color: colors.muted }}>meta de 18</span>
        </div>
        <div style={{ display: "flex", gap: 2, height: 30 }}>
          {Array.from({ length: 42 }, (_, index) => (
            <div
              key={index}
              style={{ display: "flex", flex: 1, borderRadius: 8, background: index < 28 ? "#22c55e" : "#dcfce7" }}
            />
          ))}
        </div>
        <div style={{ display: "flex", fontSize: 12, color: colors.muted }}>67% da meta deste mês alcançada.</div>
      </div>
    </div>
  );
}

const income = [
  { label: "Salário principal", value: "R$ 4.560,00", share: 68, color: "#8b5cf6" },
  { label: "Projetos freelance", value: "R$ 1.412,00", share: 21, color: "#3b82f6" },
  { label: "Dividendos e juros", value: "R$ 765,00", share: 11, color: "#10b981" },
];

function IncomePreview() {
  return (
    <div style={{ ...cardStyle, gap: 22 }}>
      <div style={{ display: "flex", fontSize: 17 }}>Fontes de renda</div>
      <div style={{ display: "flex", gap: 12 }}>
        {income.map((item) => (
          <div key={item.label} style={{ display: "flex", flex: 1, flexDirection: "column", gap: 8 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 11, color: colors.muted }}>
              <span style={{ display: "flex", width: 7, height: 7, borderRadius: 7, background: item.color }} />
              <span>
                {item.label} · {item.share}%
              </span>
            </div>
            <span style={{ fontSize: 23, letterSpacing: -0.5 }}>{item.value}</span>
          </div>
        ))}
      </div>
      <div style={{ display: "flex", gap: 5, height: 18 }}>
        {income.map((item) => (
          <div
            key={item.label}
            style={{ display: "flex", flexBasis: 0, flexGrow: item.share, borderRadius: 5, background: item.color }}
          />
        ))}
      </div>
    </div>
  );
}

const unitlessStyles = new Set(["flex", "flexGrow", "flexShrink", "fontWeight", "lineHeight", "opacity"]);
type LayoutProps = { style?: CSSProperties; children?: ReactNode; width?: number; height?: number };

// Render each element at its output dimensions instead of enlarging a rasterized layout.
function scaleLayout(node: ReactNode, scale: number): ReactNode {
  if (!isValidElement<LayoutProps>(node)) return node;
  if (typeof node.type === "function") {
    const component = node.type as (props: LayoutProps) => ReactNode;
    return scaleLayout(component(node.props), scale);
  }
  const style = Object.fromEntries(
    Object.entries(node.props.style ?? {}).map(([key, value]) => [
      key,
      typeof value === "number" && !unitlessStyles.has(key)
        ? value * scale
        : typeof value === "string"
          ? value.replace(/(-?\d*\.?\d+)px/g, (_, number) => `${Number(number) * scale}px`)
          : value,
    ]),
  );
  return cloneElement(node, {
    style,
    ...(typeof node.props.width === "number" && { width: node.props.width * scale }),
    ...(typeof node.props.height === "number" && { height: node.props.height * scale }),
    children: Children.map(node.props.children, (child) => scaleLayout(child, scale)),
  });
}

export async function createSocialImage(scale: 1 | 2 = 1) {
  const layout = (
    <div
      style={{
        display: "flex",
        width: layoutSize.width,
        height: layoutSize.height,
        padding: 48,
        gap: 48,
        background: colors.background,
        color: colors.foreground,
        fontWeight: 400,
      }}
    >
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          paddingTop: gridInset,
          paddingBottom: gridInset,
          width: 384,
          flexShrink: 0,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <img src={await getLogoDataUrl(38 * scale)} width={38} height={38} alt="" />
          <span style={{ fontSize: 30, letterSpacing: -1.5 }}>blocos</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column", marginTop: 64 - gridInset, gap: 24 }}>
          <div style={{ display: "flex", fontSize: 50, lineHeight: 1.08, letterSpacing: -2.8, fontWeight: 300 }}>
            Blocos de interface para shadcn/ui.
          </div>
          <div style={{ display: "flex", maxWidth: 330, fontSize: 23, lineHeight: 1.45, color: colors.muted }}>
            Blocos enxutos e reutilizáveis, feitos com React e Tailwind CSS.
          </div>
        </div>
        <div style={{ display: "flex", marginTop: "auto", fontSize: 16, lineHeight: 1, color: colors.muted }}>
          {new URL(site.url).hostname}
        </div>
      </div>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          width: 672,
          flexShrink: 0,
          gap: 16,
        }}
      >
        <div style={{ display: "flex", gap: 16 }}>
          <PreviewTile style={{ width: 328, height: 246 }}>
            <RevenuePreview />
          </PreviewTile>
          <PreviewTile style={{ width: 328, height: 246 }}>
            <GoalPreview />
          </PreviewTile>
        </div>
        <PreviewTile style={{ width: 672, height: 230 }}>
          <IncomePreview />
        </PreviewTile>
      </div>
    </div>
  );

  const scaledLayout = scaleLayout(layout, scale);
  if (!isValidElement(scaledLayout)) throw new Error("Social image layout must be a React element.");

  return new ImageResponse(scaledLayout, {
    width: layoutSize.width * scale,
    height: layoutSize.height * scale,
  });
}
