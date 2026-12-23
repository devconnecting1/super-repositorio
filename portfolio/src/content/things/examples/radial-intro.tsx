import { RadialIntro } from "@/components/ui/radial-intro";

export const radialIntroItems = [
  { id: 1, name: "Monograma", src: "/images/monogram.svg" },
  { id: 2, name: "Sol", src: "/sun.svg" },
  { id: 3, name: "Avião de papel", src: "/paper-plane.svg" },
  { id: 4, name: "Coração", src: "/heart.svg" },
  { id: 5, name: "Raio", src: "/lightning.svg" },
  { id: 6, name: "Planeta", src: "/planet.svg" },
  { id: 7, name: "Folha", src: "/leaf.svg" },
  { id: 8, name: "Brilho", src: "/sparkle.svg" },
  { id: 9, name: "Café", src: "/coffee.svg" },
];

export function Example() {
  return <RadialIntro orbitItems={radialIntroItems} />;
}
