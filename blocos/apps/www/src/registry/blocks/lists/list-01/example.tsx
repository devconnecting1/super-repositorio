"use client";

import Adobe from "@thesvg/react/adobe";
import Canva from "@thesvg/react/canva";
import Dropbox from "@thesvg/react/dropbox";
import Figma from "@thesvg/react/figma";
import Github from "@thesvg/react/github";
import GoogleDrive from "@thesvg/react/google-drive";
import Linear from "@thesvg/react/linear";
import Notion from "@thesvg/react/notion";
import Slack from "@thesvg/react/slack";
import Spotify from "@thesvg/react/spotify";
import Vercel from "@thesvg/react/vercel";
import Zoom from "@thesvg/react/zoom";

import { List01, type RenewalWeek } from "./list-01";

const exampleWeek: RenewalWeek = {
  rangeLabel: "25 a 31 de out.",
  total: 2209,
  count: 12,
  days: [
    {
      date: "2026-10-25",
      total: 240,
      items: [
        { name: "Figma", icon: Figma, plan: "Profissional mensal", amount: 120 },
        { name: "Notion", icon: Notion, plan: "Empresarial mensal", amount: 120 },
      ],
    },
    {
      date: "2026-10-26",
      total: 590,
      items: [
        { name: "Slack", icon: Slack, plan: "Equipe mensal", amount: 240 },
        { name: "Linear", icon: Linear, plan: "Empresarial mensal", amount: 200 },
        { name: "Vercel", icon: (props) => <Vercel variant="mono" {...props} />, plan: "Pro mensal", amount: 150 },
      ],
    },
    { date: "2026-10-27", total: 0, items: [] },
    {
      date: "2026-10-28",
      total: 129,
      items: [{ name: "GitHub", icon: Github, plan: "Equipe mensal", amount: 129 }],
    },
    {
      date: "2026-10-29",
      total: 890,
      items: [
        { name: "Dropbox", icon: Dropbox, plan: "Empresarial mensal", amount: 320 },
        { name: "Zoom", icon: Zoom, plan: "Empresarial mensal", amount: 240 },
        { name: "Google Drive", icon: GoogleDrive, plan: "Empresarial mensal", amount: 200 },
        { name: "Adobe", icon: Adobe, plan: "Creative Cloud mensal", amount: 130 },
      ],
    },
    {
      date: "2026-10-30",
      total: 360,
      items: [
        { name: "Canva", icon: Canva, plan: "Empresarial mensal", amount: 180 },
        { name: "Spotify", icon: Spotify, plan: "Assinatura anual", amount: 180 },
      ],
    },
    { date: "2026-10-31", total: 0, items: [] },
  ],
};

export default function Example() {
  return <List01 data={exampleWeek} />;
}
