import { Tabs, TabsContent, TabsList, TabsTrigger } from "@blocos/blocks-ui/components/tabs";

export default function Example() {
  return (
    <Tabs defaultValue="dados">
      <TabsList>
        <TabsTrigger value="dados">Dados</TabsTrigger>
        <TabsTrigger value="historico">Histórico</TabsTrigger>
        <TabsTrigger value="arquivos">Arquivos</TabsTrigger>
      </TabsList>
      <TabsContent value="dados" className="rounded-lg border bg-card p-4">
        Nome, telefone e endereço.
      </TabsContent>
      <TabsContent value="historico" className="rounded-lg border bg-card p-4">
        Ligação em 3 de março.
      </TabsContent>
      <TabsContent value="arquivos" className="rounded-lg border bg-card p-4">
        Contrato assinado.
      </TabsContent>
    </Tabs>
  );
}
