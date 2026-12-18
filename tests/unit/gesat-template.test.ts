import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PDFDocument } from "pdf-lib";
import { createFormData } from "../../src/features/inspecaoMedica/inspecaoMedica.defaults";
import { fillGesatPdf } from "../../src/features/inspecaoMedica/fillGesatPdf";

test("o modelo GESAT recebe os dados sem alterar suas duas páginas", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url) => {
    const path = String(url).startsWith("/fonts/")
      ? "public/fonts/DejaVuSans.ttf"
      : "public/pdf/GESAT-003-relatorio-inspecao-medica.pdf";
    return new Response(await readFile(path));
  };
  try {
    const data = createFormData();
    data.nome = "João da Silva";
    data.matricula = "0012";
    data.admissao = "2020-05-17";
    data.regime = "Efetivo";
    data.estadoCivil = "União Estável";
    data.ferias = "sim";
    data.motivoGesat = "Periódico";
    data.anamnese = "Histórico com acentuação";
    data.periodoSolicitado = true;
    data.periodoDias = "15";
    data.dataAvaliacao = "2026-12-18";
    const pdf = await PDFDocument.load(
      await (await fillGesatPdf(data)).arrayBuffer(),
    );
    const form = pdf.getForm();
    assert.equal(pdf.getPageCount(), 2);
    assert.equal(form.getTextField("Caixa de texto 1").getText(), data.nome);
    assert.equal(form.getTextField("Caixa de texto 1_4").getText(), "17");
    assert.equal(form.getTextField("Caixa de texto 1_5").getText(), "05");
    assert.equal(form.getTextField("Caixa de texto 1_6").getText(), "2020");
    assert.equal(form.getDropdown("Combo Box 4").getSelected()[0], "Efetivo");
    assert.equal(
      form.getDropdown("Combo Box 2").getSelected()[0],
      "União Estável",
    );
    assert.equal(
      form.getCheckBox("Caixa de sele#C3#A7#C3#A3o 1_2").isChecked(),
      true,
    );
    assert.equal(
      form.getRadioGroup("Bot#C3#A3o de op#C3#A7#C3#A3o 1").getSelected(),
      "3",
    );
    assert.equal(
      form.getTextField("Caixa de texto 2_2").getText(),
      data.anamnese,
    );
    assert.equal(
      form.getCheckBox("Caixa de sele#C3#A7#C3#A3o 2").isChecked(),
      true,
    );
    assert.equal(form.getTextField("Caixa de texto 4").getText(), "2026");
  } finally {
    globalThis.fetch = originalFetch;
  }
});
