import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@blocos/blocks-ui/components/accordion";

export default function Example() {
  return (
    <Accordion defaultValue={["prazo"]}>
      <AccordionItem value="prazo">
        <AccordionTrigger>Qual é o prazo de entrega?</AccordionTrigger>
        <AccordionContent>De 3 a 7 dias úteis, conforme a cidade.</AccordionContent>
      </AccordionItem>
      <AccordionItem value="troca">
        <AccordionTrigger>Posso trocar o produto?</AccordionTrigger>
        <AccordionContent>Sim, em até 30 dias, com a nota fiscal.</AccordionContent>
      </AccordionItem>
      <AccordionItem value="pagamento">
        <AccordionTrigger>Quais formas de pagamento?</AccordionTrigger>
        <AccordionContent>Pix, boleto e cartão.</AccordionContent>
      </AccordionItem>
    </Accordion>
  );
}
