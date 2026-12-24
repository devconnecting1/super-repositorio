"use client";

import { ErrorDisplay } from "./error-display";

export default function Example() {
  return (
    <ErrorDisplay
      title="Não foi possível gerar o boleto"
      message="O serviço de pagamento não respondeu."
      steps={["Confira sua internet.", "Espere um minuto e tente de novo."]}
      details="503 Service Unavailable: POST /cobrancas"
      supportHref="#"
      onRetry={() => {}}
    />
  );
}
