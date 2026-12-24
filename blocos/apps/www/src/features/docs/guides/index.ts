import type { ComponentType } from "react";

import Acessibilidade from "./acessibilidade";
import Comecar from "./comecar";
import Cores from "./cores";
import Icones from "./icones";
import Tema from "./tema";
import Textos from "./textos";
import Tipografia from "./tipografia";

export const guides: { slug: string; title: string; description: string; component: ComponentType }[] = [
  { slug: "comecar", title: "Começar", description: "Instalar o Blocos num projeto.", component: Comecar },
  { slug: "cores", title: "Cores", description: "O que cada cor significa e quando usar.", component: Cores },
  { slug: "tema", title: "Tema", description: "Claro, escuro e a cor da sua marca.", component: Tema },
  { slug: "tipografia", title: "Tipografia", description: "Tamanhos e pesos de texto.", component: Tipografia },
  { slug: "icones", title: "Ícones", description: "Quais usar e como dar nome a eles.", component: Icones },
  { slug: "textos", title: "Textos", description: "Botões, erros e telas vazias em português.", component: Textos },
  {
    slug: "acessibilidade",
    title: "Acessibilidade",
    description: "Teclado, leitor de tela, contraste e movimento.",
    component: Acessibilidade,
  },
];
