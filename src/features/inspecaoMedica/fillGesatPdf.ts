import fontkit from "@pdf-lib/fontkit";
import { PDFDocument, PDFTextField } from "pdf-lib";
import type { FormData } from "./inspecaoMedica.types";

import { gesatTemplateUrl } from "./gesatConstants";

const textFields: Record<string, keyof FormData> = {
  "Caixa de texto 1": "nome",
  "Caixa de texto 1_2": "matricula",
  "Caixa de texto 1_3": "cpf",
  "Caixa de texto 1_10": "cargo",
  "Caixa de texto 1_11": "funcao",
  "Caixa de texto 1_12": "localTrabalho",
  "Caixa de texto 1_13": "secretaria",
  "Caixa de texto 1_14": "endereco",
  "Caixa de texto 1_15": "numero",
  "Caixa de texto 1_16": "bairro",
  "Caixa de texto 1_17": "complemento",
  "Caixa de texto 1_18": "contato",
  "Caixa de texto 1_19": "email",
  "Caixa de texto 2": "descricaoFuncoes",
  "Caixa de texto 3": "outroMotivo",
  "Caixa de texto 1_38": "nomePaciente",
  "Caixa de texto 2_2": "anamnese",
  "Caixa de texto 2_3": "exames",
  "Caixa de texto 2_4": "diagnostico",
  "Caixa de texto 2_5": "cid",
  "Caixa de texto 3_2": "periodoDias",
  "Caixa de texto 3_3": "licencaDias",
  "Caixa de texto 2_6": "motivoNegacao",
  "Caixa de texto 3_4": "outroDestino",
  "Caixa de texto 3_5": "inaptoFuncao",
  "Caixa de texto 3_6": "aptoFuncao",
  "Caixa de texto 3_7": "outrosTexto",
};

const dates: [string, keyof FormData][] = [
  ["1_4", "admissao"],
  ["1_7", "nascimento"],
  ["1_20", "feriasInicio"],
  ["1_23", "feriasFim"],
  ["1_26", "dataServidor"],
  ["1_29", "dataChefia"],
  ["1_32", "afastadoDesde"],
  ["1_35", "readaptadoDesde"],
  ["1_39", "periodoInicio"],
  ["1_42", "licencaInicio"],
  ["1_45", "licencaFim"],
  ["1_48", "dataAvaliacao"],
];

function dateParts(value: string): [string, string, string] {
  if (!value) return ["", "", ""];
  const parts = value.includes("-")
    ? value.split("-").reverse()
    : value.split("/");
  return [parts[0] || "", parts[1] || "", parts[2] || ""];
}

export async function fillGesatPdf(data: FormData): Promise<Blob> {
  const [template, fontData] = await Promise.all([
    fetch(gesatTemplateUrl).then((response) => {
      if (!response.ok) throw new Error("Modelo indisponível");
      return response.arrayBuffer();
    }),
    fetch("/fonts/DejaVuSans.ttf").then((response) => {
      if (!response.ok) throw new Error("Fonte indisponível");
      return response.arrayBuffer();
    }),
  ]);
  const document = await PDFDocument.load(template);
  document.registerFontkit(fontkit);
  const font = await document.embedFont(fontData, { subset: true });
  const form = document.getForm();
  const setText = (name: string, value: string) => {
    if (!value) return;
    const field = form.getTextField(name);
    field.setText(value);
    field.setFontSize(
      field instanceof PDFTextField && field.isMultiline() ? 8 : 7,
    );
    field.updateAppearances(font);
  };
  for (const [name, key] of Object.entries(textFields)) {
    setText(name, String(data[key] || ""));
  }
  for (const [base, key] of dates) {
    const [day, month, year] = dateParts(String(data[key] || ""));
    const start = Number(base.split("_")[1]);
    [day, month, year].forEach((part, index) => {
      const number = start + index;
      const name = number <= 49 ? `Caixa de texto 1_${number}` : "";
      if (name) setText(name, part);
    });
  }
  // The last year box has a unique name in the source file.
  const [, , evaluationYear] = dateParts(data.dataAvaliacao);
  setText("Caixa de texto 4", evaluationYear);
  if (data.regime) form.getDropdown("Combo Box 4").select(data.regime);
  if (data.sexo) form.getDropdown("Combo Box 1").select(data.sexo);
  if (data.estadoCivil)
    form.getDropdown("Combo Box 2").select(data.estadoCivil);
  const checks: [string, boolean][] = [
    ["Caixa de sele#C3#A7#C3#A3o 1", data.ferias === "nao"],
    ["Caixa de sele#C3#A7#C3#A3o 1_2", data.ferias === "sim"],
    ["Caixa de sele#C3#A7#C3#A3o 1_4", data.afastado === "sim"],
    ["Caixa de sele#C3#A7#C3#A3o 1_3", data.afastado === "nao"],
    ["Caixa de sele#C3#A7#C3#A3o 1_5", data.readaptado === "sim"],
    ["Caixa de sele#C3#A7#C3#A3o 1_6", data.readaptado === "nao"],
    ["Caixa de sele#C3#A7#C3#A3o 2", data.periodoSolicitado],
    ["Caixa de sele#C3#A7#C3#A3o 3", data.licencaConcedida],
    ["Caixa de sele#C3#A7#C3#A3o 3_2", data.licencaNegada],
    ["Caixa de sele#C3#A7#C3#A3o 3_3", data.encaminhar],
    ["Caixa de sele#C3#A7#C3#A3o 3_4", data.inapto],
    ["Caixa de sele#C3#A7#C3#A3o 4", data.apto],
    ["Caixa de sele#C3#A7#C3#A3o 4_2", data.outros],
  ];
  checks.forEach(([name, checked]) => {
    if (checked) form.getCheckBox(name).check();
  });
  const motives = [
    "Admissional",
    "Demissional",
    "Periódico",
    "Retorno ao Trabalho",
    "Readaptação / Restrição Médica",
    "Licença por Acidente de Trabalho",
    "Licença para Tratamento de Saúde",
    "Outros",
  ];
  const motiveIndex = motives.indexOf(data.motivoGesat);
  if (motiveIndex >= 0)
    form
      .getRadioGroup("Bot#C3#A3o de op#C3#A7#C3#A3o 1")
      .select(String(motiveIndex + 1));
  const destinations = ["IPREM", "INSS", "Outro"];
  const destinationIndex = destinations.indexOf(data.destino);
  if (destinationIndex >= 0)
    form
      .getRadioGroup("Bot#C3#A3o de op#C3#A7#C3#A3o 2")
      .select(String(destinationIndex + 1));
  return new Blob([await document.save()], { type: "application/pdf" });
}
