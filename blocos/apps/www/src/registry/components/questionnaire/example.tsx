"use client";

import {
  Questionnaire,
  QuestionnaireActions,
  QuestionnaireChoice,
  QuestionnaireChoiceDescription,
  QuestionnaireChoices,
  QuestionnaireError,
  QuestionnaireInput,
  QuestionnaireItem,
  QuestionnaireNext,
  QuestionnairePrevious,
  QuestionnaireProgress,
  QuestionnaireSkip,
  QuestionnaireSubmit,
  QuestionnaireTitle,
} from "@blocos/blocks-ui/components/questionnaire";
import { useState } from "react";

const perguntas = [
  {
    name: "servico",
    required: true,
    titulo: "O que você precisa?",
    opcoes: [
      { value: "site", label: "Site", detalhe: "Página da empresa ou de um produto" },
      { value: "sistema", label: "Sistema", detalhe: "Cadastros, agenda e cobranças" },
      { value: "atendimento", label: "Atendimento com IA", detalhe: "Respostas no WhatsApp" },
    ],
  },
  {
    name: "prazo",
    required: false,
    titulo: "Para quando?",
    opcoes: [
      { value: "urgente", label: "Este mês", detalhe: "" },
      { value: "sem-pressa", label: "Sem pressa", detalhe: "" },
    ],
  },
];

export default function Example() {
  const [resumo, setResumo] = useState("");

  if (resumo) {
    return (
      <p role="status" className="text-center text-sm">
        Pedido anotado: {resumo}.
      </p>
    );
  }

  return (
    <Questionnaire
      items={perguntas.map(({ name, required, opcoes }) => ({ name, required, choices: opcoes }))}
      onSubmit={(event) => {
        event.preventDefault();
        const dados = new FormData(event.currentTarget);
        setResumo(
          perguntas
            .flatMap(({ name, opcoes }) => opcoes.filter((opcao) => opcao.value === dados.get(name)))
            .map((opcao) => opcao.label.toLowerCase())
            .join(", "),
        );
      }}
    >
      <QuestionnaireProgress
        render={(props, estado) => (
          <div {...props} aria-label="Progresso" aria-valuetext={`Pergunta ${estado.current} de ${estado.total}`}>
            Pergunta {String(estado.current)} de {String(estado.total)}
          </div>
        )}
      />
      {perguntas.map((pergunta) => (
        <QuestionnaireItem key={pergunta.name} name={pergunta.name} required={pergunta.required}>
          <QuestionnaireTitle>{pergunta.titulo}</QuestionnaireTitle>
          <QuestionnaireChoices>
            {pergunta.opcoes.map((opcao) => (
              <QuestionnaireChoice key={opcao.value} value={opcao.value}>
                <span className="font-medium">{opcao.label}</span>
                {opcao.detalhe && <QuestionnaireChoiceDescription>{opcao.detalhe}</QuestionnaireChoiceDescription>}
              </QuestionnaireChoice>
            ))}
            {pergunta.name === "servico" && (
              <QuestionnaireInput aria-label="Outro serviço" placeholder="Outro: escreva aqui" />
            )}
          </QuestionnaireChoices>
          <QuestionnaireError>Escolha uma resposta para continuar.</QuestionnaireError>
        </QuestionnaireItem>
      ))}
      <QuestionnaireActions>
        <QuestionnairePrevious>Voltar</QuestionnairePrevious>
        <QuestionnaireSkip>Pular</QuestionnaireSkip>
        <QuestionnaireNext>Próxima</QuestionnaireNext>
        <QuestionnaireSubmit>Enviar pedido</QuestionnaireSubmit>
      </QuestionnaireActions>
    </Questionnaire>
  );
}
