import type { ComponentType } from "react";

import Agenda from "@/registry/patterns/agenda";
import Atendimento from "@/registry/patterns/atendimento";
import CadastroCliente from "@/registry/patterns/cadastro-cliente";
import FichaDoCliente from "@/registry/patterns/ficha-do-cliente";
import Janelas from "@/registry/patterns/janelas";
import NovaCobranca from "@/registry/patterns/nova-cobranca";
import Painel from "@/registry/patterns/painel";
import Recebimentos from "@/registry/patterns/recebimentos";
import TabelaClientes from "@/registry/patterns/tabela-clientes";
import TabelaCobrancas from "@/registry/patterns/tabela-cobrancas";
import TelasVazias from "@/registry/patterns/telas-vazias";

export type Pattern = {
  slug: string;
  title: string;
  description: string;
  when: string;
  tips: string[];
  examples: { file: string; title: string; component: ComponentType }[];
};

export const patterns: Pattern[] = [
  {
    slug: "formularios",
    title: "Formulários",
    description: "Cadastrar e editar, com rótulos, erros e salvamento.",
    when: "Sempre que a pessoa informa dados: cliente, imóvel, cobrança.",
    tips: [
      "Uma coluna; campos lado a lado só quando são curtos e ligados.",
      "Peça só o necessário e diga o que é opcional.",
      "Mostre o erro junto do campo e mantenha o que já foi digitado.",
      "O botão diz o que acontece: Salvar cliente, Criar cobrança.",
    ],
    examples: [
      { file: "cadastro-cliente", title: "Cadastro de cliente", component: CadastroCliente },
      { file: "nova-cobranca", title: "Nova cobrança", component: NovaCobranca },
    ],
  },
  {
    slug: "tabelas",
    title: "Tabelas",
    description: "Listas com busca, ordem, filtro e totais.",
    when: "Comparar vários registros do mesmo tipo.",
    tips: [
      "A primeira coluna identifica a linha.",
      "Números à direita, com o mesmo número de casas.",
      "No celular, deixe poucas colunas ou permita rolar para o lado.",
      "Mais de uma tela de linhas pede busca e páginas.",
    ],
    examples: [
      { file: "tabela-clientes", title: "Clientes", component: TabelaClientes },
      { file: "tabela-cobrancas", title: "Cobranças por situação", component: TabelaCobrancas },
    ],
  },
  {
    slug: "telas-vazias",
    title: "Telas vazias e erros",
    description: "O que mostrar quando não há nada ou algo falhou.",
    when: "Primeiro uso, busca sem resultado, dia sem visitas e falhas.",
    tips: [
      "Diga por que está vazio e qual é o próximo passo.",
      "Numa busca, ofereça limpar os filtros.",
      "Num erro, diga se os dados estão salvos e deixe tentar de novo.",
    ],
    examples: [{ file: "telas-vazias", title: "Quatro situações", component: TelasVazias }],
  },
  {
    slug: "navegacao",
    title: "Navegação",
    description: "Menu, caminho da página, cabeçalho e abas.",
    when: "Sistemas com várias áreas.",
    tips: [
      "Menu lateral para as áreas; abas para visões da mesma área.",
      "O caminho da página mostra onde a pessoa está.",
      "Uma ação principal no cabeçalho.",
    ],
    examples: [{ file: "painel", title: "Estrutura de um painel", component: Painel }],
  },
  {
    slug: "janelas",
    title: "Janelas",
    description: "Janela, painel lateral ou confirmação.",
    when: "Fazer algo sem sair da tela.",
    tips: [
      "Janela para algo curto; painel lateral para detalhes e formulários maiores.",
      "Confirmação só antes do que não dá para desfazer, dizendo o que se perde.",
      "Fluxos longos ganham uma página própria.",
    ],
    examples: [{ file: "janelas", title: "Três escolhas", component: Janelas }],
  },
  {
    slug: "graficos",
    title: "Gráficos e números",
    description: "Indicadores e gráficos do mês.",
    when: "Mostrar andamento e comparar períodos.",
    tips: [
      "O número principal primeiro, o gráfico depois.",
      "Barras para comparar meses, linha para tendência.",
      "Dê título, período e unidade.",
    ],
    examples: [{ file: "recebimentos", title: "Recebimentos", component: Recebimentos }],
  },
  {
    slug: "layout",
    title: "Layout de página",
    description: "Largura, cabeçalho e seções.",
    when: "Páginas de ficha, configurações e detalhes.",
    tips: [
      "Uma largura confortável; só tabelas e mapas usam a tela toda.",
      "Seções com título curto e espaço entre elas.",
      "Ações junto do título que elas afetam.",
    ],
    examples: [{ file: "ficha-do-cliente", title: "Ficha do cliente", component: FichaDoCliente }],
  },
  {
    slug: "agenda",
    title: "Agenda",
    description: "Calendário com os compromissos do dia.",
    when: "Visitas, atendimentos e horários marcados.",
    tips: ["Marque no calendário os dias com compromisso.", "Mostre hora, pessoa e lugar, e se está confirmado."],
    examples: [{ file: "agenda", title: "Visitas da semana", component: Agenda }],
  },
  {
    slug: "atendimento",
    title: "Atendimento e IA",
    description: "Conversa, quem está junto e o que o assistente fez.",
    when: "Suporte e vendas por mensagem, com ou sem IA.",
    tips: [
      "Mostre quem fala e a hora de cada mensagem.",
      "Se a IA agir, mostre os passos para a pessoa conferir.",
      "Avise quando a conexão cair e não apague o que foi digitado.",
    ],
    examples: [{ file: "atendimento", title: "Atendimento de imobiliária", component: Atendimento }],
  },
];
