"use client";

import { InputOTP, InputOTPGroup, InputOTPSlot } from "@blocos/blocks-ui/components/input-otp";
import { useId, useState } from "react";

export default function Example() {
  const id = useId();
  const [codigo, setCodigo] = useState("483920");
  const errado = codigo.length === 6 && codigo !== "123456";

  return (
    <div className="flex flex-col items-center gap-2">
      <InputOTP
        maxLength={6}
        value={codigo}
        onChange={setCodigo}
        aria-label="Código de 6 números"
        aria-describedby={id}
        aria-invalid={errado}
      >
        <InputOTPGroup>
          {[0, 1, 2, 3, 4, 5].map((posicao) => (
            <InputOTPSlot key={posicao} index={posicao} aria-invalid={errado} />
          ))}
        </InputOTPGroup>
      </InputOTP>
      <p id={id} role="status" className={errado ? "text-sm text-destructive" : "text-sm text-muted-foreground"}>
        {errado ? "Código errado. Nesta demonstração, o certo é 123456." : "Digite o código recebido."}
      </p>
    </div>
  );
}
