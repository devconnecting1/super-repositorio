"use client";

import { TreeView } from "./tree-view";

export default function Example() {
  return (
    <div className="rounded-lg border bg-card p-2">
      <TreeView
        label="Arquivos da imobiliária"
        defaultExpanded={["contratos", "2027"]}
        nodes={[
          {
            id: "contratos",
            label: "Contratos",
            children: [
              {
                id: "2027",
                label: "2027",
                children: [
                  { id: "c1", label: "Rua das Acácias.pdf" },
                  { id: "c2", label: "Vila Jatobá.pdf" },
                ],
              },
              { id: "modelo", label: "Modelo de aluguel.docx" },
            ],
          },
          { id: "fotos", label: "Fotos", children: [{ id: "f1", label: "Sala.jpg" }] },
          { id: "leia", label: "Como organizar.txt" },
        ]}
      />
    </div>
  );
}
