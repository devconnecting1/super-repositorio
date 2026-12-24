import { LockKeyhole } from "lucide-react";

import { MyName } from "@/components/me";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

import { profile } from "./profile-data";
import { ProfileDocuments } from "./profile-documents";
import { EmploymentDetails } from "./profile-employment-details";
import { ProfileHeader } from "./profile-header";
import { ProfileOverview } from "./profile-overview";
import { PersonalDetails } from "./profile-personal-details";
import { ProfileStatusSidebar } from "./profile-status-sidebar";
import { SamplePerson } from "./sample-person";
import { TimeOffDetails } from "./profile-time-off-details";

/** Perfil de RH do modelo, com dados de exemplo. Só na visão de administrador. */
export function SampleProfile() {
  return (
    <SamplePerson>
      <div className="flex flex-col gap-4 py-4">
        <p className="bg-muted/50 mx-4 rounded-lg border p-3 text-sm">
          Abaixo, a tela de perfil de exemplo, visível só para o administrador.
        </p>
        <Breadcrumb className="px-4">
          <BreadcrumbList>
            <BreadcrumbItem>
              <span>Painel</span>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <span>Pessoas</span>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <span>Lista de pessoas</span>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <span>
                <MyName />
              </span>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>Dados do perfil</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
        <ProfileHeader profile={profile} />

        <Tabs className="min-h-0 flex-1 gap-0" defaultValue="overview">
          <div className="scroll-row border-y pb-0">
            <TabsList
              className="w-max min-w-full justify-start gap-4 px-4 *:data-[slot=tabs-trigger]:flex-none"
              variant="line"
            >
              <TabsTrigger value="overview">Visão geral</TabsTrigger>
              <TabsTrigger value="personal">Pessoal</TabsTrigger>
              <TabsTrigger value="employment">Contrato</TabsTrigger>
              <TabsTrigger value="compensation">Remuneração</TabsTrigger>
              <TabsTrigger value="time-off">Folgas</TabsTrigger>
              <TabsTrigger value="documents">Documentos</TabsTrigger>
            </TabsList>
          </div>

          <div className="px-4 md:px-6">
            <TabsContent value="overview">
              <div className="grid lg:grid-cols-[minmax(0,1fr)_auto_18rem]">
                <div className="py-4 lg:pr-6">
                  <ProfileOverview profile={profile} />
                </div>
                <Separator className="hidden lg:block" orientation="vertical" />
                <div className="py-4 lg:pl-6">
                  <ProfileStatusSidebar profile={profile} />
                </div>
              </div>
            </TabsContent>

            <TabsContent className="py-4" value="personal">
              <PersonalDetails profile={profile} />
            </TabsContent>

            <TabsContent className="py-4" value="employment">
              <EmploymentDetails profile={profile} />
            </TabsContent>

            <TabsContent className="py-4" value="compensation">
              <div className="flex items-start gap-3">
                <LockKeyhole aria-hidden="true" className="text-muted-foreground size-4" />
                <div>
                  <p className="text-sm font-medium">Informação restrita</p>
                  <p className="text-muted-foreground mt-0.5 text-sm">Visível para o RH e o financeiro autorizado.</p>
                </div>
              </div>
            </TabsContent>

            <TabsContent className="py-4" value="time-off">
              <TimeOffDetails profile={profile} />
            </TabsContent>

            <TabsContent className="py-4" value="documents">
              <ProfileDocuments documents={profile.documents} />
            </TabsContent>
          </div>
        </Tabs>
      </div>
    </SamplePerson>
  );
}
