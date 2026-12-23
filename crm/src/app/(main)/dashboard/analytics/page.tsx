import type { Metadata } from "next";

import { MyName } from "@/components/me";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

import { AnalyticsKpiStrip } from "./_components/analytics-kpi-strip";
import { AnalyticsToolbar } from "./_components/analytics-toolbar";
import { RealtimeVisitors } from "./_components/realtime-visitors";
import { TopPages } from "./_components/top-pages";
import { TopTrafficSources } from "./_components/top-traffic-sources";
import { TrafficQuality } from "./_components/traffic-quality";

// Import this stylesheet in any page or component that renders country flag classes.
import "@/styles/flag-icons/flags.css";

export const metadata: Metadata = {
  title: "Painel de análises",
  description: "Conheça um painel de análises com tráfego, visitantes ao vivo, desempenho de páginas e conversão.",
  alternates: {
    canonical: "/dashboard/analytics",
  },
};

export default function Page() {
  return (
    <div className="flex flex-col gap-4">
      <div className="space-y-1">
        <h1 className="text-3xl tracking-tight">
          Olá, <MyName part="first" />
        </h1>
        <p className="text-muted-foreground text-sm">Acompanhe tráfego, engajamento e conversão numa só tela.</p>
      </div>

      <Tabs defaultValue="overview" className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="scroll-row">
            <TabsList className="w-max gap-1">
              <TabsTrigger value="overview">Visão geral</TabsTrigger>
              <TabsTrigger value="audience">Público</TabsTrigger>
              <TabsTrigger value="acquisition">Aquisição</TabsTrigger>
              <TabsTrigger value="engagement">Engajamento</TabsTrigger>
              <TabsTrigger value="conversions">Conversões</TabsTrigger>
            </TabsList>
          </div>

          <AnalyticsToolbar />
        </div>

        <TabsContent value="overview" className="flex flex-col gap-4">
          <AnalyticsKpiStrip />

          <div className="grid grid-cols-1 items-stretch gap-4 xl:grid-cols-12">
            <div className="xl:col-span-7">
              <TrafficQuality />
            </div>
            <div className="xl:col-span-5">
              <RealtimeVisitors />
            </div>
          </div>

          <div className="grid grid-cols-1 items-stretch gap-4 xl:grid-cols-12">
            <div className="xl:col-span-7">
              <TopPages />
            </div>
            <div className="xl:col-span-5 xl:col-start-8">
              <TopTrafficSources />
            </div>
          </div>
        </TabsContent>

        <TabsContent value="audience">
          <div className="border-border text-muted-foreground flex h-64 items-center justify-center rounded-xl border border-dashed">
            A visão de público chega em breve.
          </div>
        </TabsContent>

        <TabsContent value="acquisition">
          <div className="border-border text-muted-foreground flex h-64 items-center justify-center rounded-xl border border-dashed">
            A visão de aquisição chega em breve.
          </div>
        </TabsContent>

        <TabsContent value="engagement">
          <div className="border-border text-muted-foreground flex h-64 items-center justify-center rounded-xl border border-dashed">
            A visão de engajamento chega em breve.
          </div>
        </TabsContent>

        <TabsContent value="conversions">
          <div className="border-border text-muted-foreground flex h-64 items-center justify-center rounded-xl border border-dashed">
            A visão de conversões chega em breve.
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
