// Confere o código PIX (src/lib/pix.ts). Roda no CI: npm test. Só dados fictícios.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { stripTypeScriptTypes } from "node:module";
import { test } from "node:test";

// O arquivo do app, sem os tipos, carregado como módulo: vale sem mexer no package.json do projeto.
const source = stripTypeScriptTypes(await readFile(new URL("../src/lib/pix.ts", import.meta.url), "utf8"));
const lib = `data:text/javascript,${encodeURIComponent(source)}`;
const { normalizeKey, pixCode, pixText, pixTxid } = await import(lib);

// O exemplo de QR estático do Manual de Padrões para Iniciação do Pix, do Banco Central.
const MANUAL = {
  kind: "aleatoria",
  key: "123e4567-e12b-12d1-a456-426655440000",
  holder: "Fulano de Tal",
  city: "BRASILIA",
};

test("o exemplo do manual do Banco Central sai igual, até o CRC", () => {
  assert.equal(
    pixCode(MANUAL),
    "00020126580014br.gov.bcb.pix0136123e4567-e12b-12d1-a456-4266554400005204000053039865802BR" +
      "5913Fulano de Tal6008BRASILIA62070503***63041D3D",
  );
});

test("o valor entra com ponto e duas casas, e o identificador vai junto", () => {
  const code = pixCode(MANUAL, 1234.5, "SIGRAabc123");
  assert.match(code, /5303986/);
  assert.match(code, /54071234\.50/);
  assert.match(code, /62150511SIGRAabc123/);
  assert.match(code, /6304[0-9A-F]{4}$/);
});

test("a chave é arrumada para o formato do QR", () => {
  assert.equal(normalizeKey("celular", "(11) 91234-5678"), "+5511912345678");
  assert.equal(normalizeKey("celular", "+55 11 91234-5678"), "+5511912345678");
  assert.equal(normalizeKey("email", " Financeiro@EstudioIpe.example "), "financeiro@estudioipe.example");
  assert.equal(
    normalizeKey("aleatoria", "123E4567-E89B-42D3-A456-426655440000"),
    "123e4567-e89b-42d3-a456-426655440000",
  );
  // Números de exemplo, com os dígitos verificadores certos.
  assert.equal(normalizeKey("cpf", "123.456.789-09"), "12345678909");
  assert.equal(normalizeKey("cnpj", "11.222.333/0001-81"), "11222333000181");
  assert.equal(normalizeKey("cnpj", "12.abc.345/01de-35"), "12ABC34501DE35");
});

test("chave errada é recusada", () => {
  assert.equal(normalizeKey("cpf", "123.456.789-00"), null);
  assert.equal(normalizeKey("cpf", "111.111.111-11"), null);
  assert.equal(normalizeKey("cnpj", "11.222.333/0001-80"), null);
  assert.equal(normalizeKey("celular", "11 1234-5678"), null);
  assert.equal(normalizeKey("email", "sem-arroba.example"), null);
  assert.equal(normalizeKey("aleatoria", "123"), null);
});

test("nome e cidade ficam só com letras sem acento, no tamanho do campo", () => {
  assert.equal(pixText("Estúdio Ipê & Cia.", 25), "Estudio Ipe & Cia.");
  assert.equal(pixText("São José dos Campos", 15), "Sao Jose dos Ca");
  assert.equal(pixTxid("SIGRA", "0a1b2c3d-4e5f-6789-abcd-ef0123456789"), "SIGRA0a1b2c3d4e5f6789abcd");
});
