import { Button } from "@blocos/blocks-ui/components/button";

import { Lista, Texto, Titulo } from "../prose";

export default function Guia() {
  return (
    <>
      <Texto>
        Uma tela acessível funciona pelo teclado, com leitor de tela, com zoom e para quem não distingue cores. Os
        componentes já fazem boa parte; o resto depende de como são usados.
      </Texto>
      <Titulo>Teste com o teclado</Titulo>
      <Texto>Aperte Tab e veja o contorno passar pelos botões. Enter e Espaço ativam.</Texto>
      <div className="flex flex-wrap gap-2 rounded-xl border bg-card p-4">
        <Button>Salvar</Button>
        <Button variant="outline">Cancelar</Button>
        <Button variant="ghost">Ajuda</Button>
      </div>
      <Titulo>Lista de conferência</Titulo>
      <Lista
        itens={[
          "Todo campo tem um rótulo visível ou um aria-label.",
          "Botão só com ícone tem nome, como aria-label=“Fechar”.",
          "Erros aparecem junto do campo e são lidos (role=alert ou FieldError).",
          "O contorno de foco nunca é apagado.",
          "Informação não depende só de cor.",
          "Animações respeitam “reduzir movimento” (motion-reduce).",
          "A tela funciona com 200% de zoom e no celular.",
        ]}
      />
    </>
  );
}
