"use client";

import { ArrowRight } from "lucide-react";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { type ChartConfig, ChartContainer } from "@/components/ui/chart";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

const performanceHighlights = [
  {
    className: "G11A",
    start: 1.25,
    duration: 1.45,
    subject: "Matemática",
    score: 84,
    students: [
      { initials: "OD", name: "Olívia Dias", achievement: "Destaque do ano", score: 96 },
      { initials: "EM", name: "Enzo Martins", achievement: "Excelência em resolução de problemas", score: 91 },
      { initials: "SW", name: "Sofia Werneck", achievement: "Maior evolução", score: 88 },
    ],
  },
  {
    className: "G11B",
    start: 0.72,
    duration: 1.75,
    subject: "Literatura",
    score: 78,
    students: [{ initials: "IA", name: "Isabela Andrade", achievement: "Prêmio de análise crítica", score: 93 }],
  },
  {
    className: "G11C",
    start: 1.35,
    duration: 1.9,
    subject: "Física",
    score: 80,
    students: [
      { initials: "AB", name: "Alexandre Barros", achievement: "Destaque do ano", score: 95 },
      { initials: "MG", name: "Marina Gomes", achievement: "Excelência em laboratório", score: 92 },
      { initials: "NM", name: "Nicolas Moreira", achievement: "Maior evolução", score: 87 },
    ],
  },
  {
    className: "G11D",
    start: 2.22,
    duration: 1.66,
    subject: "História",
    score: 73,
    students: [
      { initials: "ET", name: "Emanuela Torres", achievement: "Excelência em pesquisa", score: 90 },
      { initials: "WJ", name: "William Junqueira", achievement: "Desempenho constante", score: 86 },
    ],
  },
];

const chartConfig = {
  duration: {
    label: "Nota",
    color: "var(--chart-3)",
  },
} satisfies ChartConfig;

type PerformanceHighlight = (typeof performanceHighlights)[number];

function PerformanceHighlightBar({
  height = 0,
  payload,
  width = 0,
  x = 0,
  y = 0,
}: {
  height?: number;
  payload?: PerformanceHighlight;
  width?: number;
  x?: number;
  y?: number;
}) {
  if (!payload) {
    return null;
  }

  const barHeight = Math.min(32, height);
  const barY = y + (height - barHeight) / 2;
  const radius = barHeight / 2;
  const fillWidth = Math.max(width * (payload.score / 100), 86);
  const avatarSize = 22;
  const avatarStart = x + 8;
  const avatarY = barY + (barHeight - avatarSize) / 2 - 1.5;
  const labelX = avatarStart + payload.students.length * 14 + 14;

  return (
    <g>
      <rect
        fill="color-mix(in oklch, var(--color-duration) 18%, transparent)"
        height={barHeight}
        rx={radius}
        width={width}
        x={x}
        y={barY}
      />
      <rect fill="var(--color-duration)" height={barHeight} rx={radius} width={fillWidth} x={x} y={barY} />

      {payload.students.map((student, index) => {
        const avatarX = avatarStart + index * 14;

        return (
          <foreignObject
            height={avatarSize + 4}
            key={student.initials}
            overflow="visible"
            width={avatarSize + 4}
            x={avatarX - 2}
            y={avatarY}
          >
            <Tooltip>
              <TooltipTrigger
                aria-label={student.name}
                className="focus-visible:ring-ring flex size-5 rounded-full outline-none focus-visible:ring-2"
                type="button"
              >
                <Avatar className="bg-muted size-5" size="sm">
                  <AvatarFallback className="text-foreground">{student.initials}</AvatarFallback>
                </Avatar>
              </TooltipTrigger>
              <TooltipContent side="top" sideOffset={8}>
                <div className="grid gap-1">
                  <p>{student.name}</p>
                  <p>
                    {student.achievement} · {student.score}%
                  </p>
                  <p>
                    {payload.className} · {payload.subject}
                  </p>
                </div>
              </TooltipContent>
            </Tooltip>
          </foreignObject>
        );
      })}

      <text
        dominantBaseline="middle"
        x={labelX}
        y={barY + barHeight / 2 + 0.5}
        className="fill-primary-foreground text-xs font-medium"
      >
        {payload.subject}
      </text>

      <text
        dominantBaseline="middle"
        fill="var(--foreground)"
        fontSize={11}
        textAnchor="end"
        x={x + width - 10}
        y={barY + barHeight / 2 + 0.5}
        className="font-medium tabular-nums"
      >
        {payload.score}%
      </text>
    </g>
  );
}

export function PerformanceHighlights() {
  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="text-sm">Destaques de desempenho</CardTitle>
        <CardAction className="text-muted-foreground flex items-center gap-1 text-xs">
          Ver análises <ArrowRight className="size-4" />
        </CardAction>
      </CardHeader>
      <CardContent>
        <div className="scroll-row">
          <ChartContainer config={chartConfig} className="h-70 w-full min-w-[34rem]">
            <BarChart
              accessibilityLayer
              data={performanceHighlights}
              layout="vertical"
              margin={{ bottom: 0, left: 0, right: 8, top: 0 }}
            >
              <CartesianGrid horizontal={false} strokeDasharray="4 4" />
              <XAxis
                axisLine={false}
                domain={[0, 4]}
                tickFormatter={(value) => ["Seg", "Ter", "Qua", "Qui", "Sex"][Number(value)] ?? ""}
                tickLine={false}
                tickMargin={10}
                ticks={[0, 1, 2, 3, 4]}
                type="number"
              />
              <YAxis axisLine={false} dataKey="className" tickLine={false} tickMargin={10} type="category" width={45} />
              <Bar dataKey="start" fill="transparent" stackId="timeline" />
              <Bar dataKey="duration" shape={<PerformanceHighlightBar />} stackId="timeline" />
            </BarChart>
          </ChartContainer>
        </div>
      </CardContent>
    </Card>
  );
}
