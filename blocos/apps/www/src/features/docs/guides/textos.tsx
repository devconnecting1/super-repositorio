import { FacaEvite, Lista, Texto, Titulo } from "../prose";

export default function Guia() {
  return (
    <>
      <Texto>
        Os textos da tela falam como uma pessoa atenciosa: dizem o que aconteceu e o que fazer, sem jargão e sem culpar
        quem está usando.
      </Texto>
      <Titulo>Botões e títulos</Titulo>
      <FacaEvite
        pares={[
          ["Salvar cliente", "OK"],
          ["Excluir imóvel", "Sim"],
          ["Enviar cobrança", "Clique aqui para enviar"],
        ]}
      />
      <Titulo>Erros e telas vazias</Titulo>
      <FacaEvite
        pares={[
          ["Confira o CPF: falta um número.", "Erro 422: campo inválido."],
          ["Nenhum cliente ainda. Cadastre o primeiro.", "Sem dados."],
          ["A internet caiu. Seus dados estão salvos.", "Falha na requisição."],
        ]}
      />
      <Titulo>Números e datas em português</Titulo>
      <Lista
        itens={[
          "Dinheiro: R$ 1.250,00, com Intl.NumberFormat em pt-BR.",
          "Datas: 24/12/2026 em tabelas; “quinta, 24 de dezembro” em textos.",
          "Horas: 09:41. Telefone: (21) 90000-0000.",
        ]}
      />
    </>
  );
}
