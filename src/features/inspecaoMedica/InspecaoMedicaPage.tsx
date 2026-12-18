import { useEffect, useRef, useState } from "react";
import { FormSurface } from "../../components/forms/FormSurface";
import { Input, Select, Textarea } from "../../components/ui/Controls";
import { createFormData } from "./inspecaoMedica.defaults";
import type { FormData } from "./inspecaoMedica.types";
import {
  gesatBlankFileName,
  gesatFilledFileName,
  gesatTemplateUrl,
} from "./gesatConstants";
import styles from "./InspecaoMedicaPage.module.css";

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

export default function InspecaoMedicaPage() {
  const [data, setData] = useState<FormData>(createFormData);
  const [result, setResult] = useState<{
    status: "editing" | "generating" | "ready" | "error";
    url: string;
  }>({ status: "editing", url: "" });
  const ticket = useRef(0);
  const currentUrl = useRef("");
  const signature = JSON.stringify(data);
  useEffect(() => {
    const generation = ticket;
    generation.current++;
    if (currentUrl.current) URL.revokeObjectURL(currentUrl.current);
    currentUrl.current = "";
    setResult({ status: "editing", url: "" });
    return () => {
      generation.current++;
      if (currentUrl.current) URL.revokeObjectURL(currentUrl.current);
    };
  }, [signature]);
  const set = (key: keyof FormData, value: string | boolean) =>
    setData((previous) => ({ ...previous, [key]: value }));
  const field = (key: keyof FormData, label: string, type = "text") => (
    <Input
      id={key}
      name={key}
      label={label}
      type={type}
      value={String(data[key])}
      mask={key === "cpf" ? "cpf" : key === "contato" ? "phone" : undefined}
      onChange={(event) => set(key, event.target.value)}
    />
  );
  const area = (key: keyof FormData, label: string, rows = 4) => (
    <Textarea
      id={key}
      name={key}
      label={label}
      rows={rows}
      value={String(data[key])}
      onChange={(event) => set(key, event.target.value)}
    />
  );
  const choice = (key: keyof FormData, label: string, options: string[]) => (
    <fieldset className={styles.choice}>
      <legend>{label}</legend>
      <div className={styles.options}>
        {options.map((option) => (
          <label key={option}>
            <input
              type="radio"
              name={key}
              value={option}
              checked={data[key] === option}
              onChange={() => set(key, option)}
            />
            {option === "sim" ? "Sim" : option === "nao" ? "Não" : option}
          </label>
        ))}
      </div>
    </fieldset>
  );
  const check = (key: keyof FormData, label: string) => (
    <label className={styles.check}>
      <input
        type="checkbox"
        checked={Boolean(data[key])}
        onChange={(event) => set(key, event.target.checked)}
      />
      {label}
    </label>
  );
  const generate = async () => {
    if (result.status === "generating") return;
    const version = ++ticket.current;
    const snapshot = structuredClone(data);
    setResult({ status: "generating", url: "" });
    try {
      const { fillGesatPdf } = await import("./fillGesatPdf");
      const blob = await fillGesatPdf(snapshot);
      if (version !== ticket.current) return;
      const url = URL.createObjectURL(blob);
      currentUrl.current = url;
      setResult({ status: "ready", url });
    } catch (error) {
      if (version === ticket.current) {
        console.error("Falha ao preparar relatório GESAT", error);
        setResult({ status: "error", url: "" });
      }
    }
  };
  return (
    <FormSurface className={styles.surface}>
      <header className={styles.header}>
        <p>
          GESAT – Gerência de Saúde Ocupacional, Segurança do Trabalho e
          Assistência ao Servidor
        </p>
        <p>
          Preencha na tela e baixe o relatório com os dados, ou baixe o modelo
          vazio para editar depois.
        </p>
        <a
          className={styles.blank}
          href={gesatTemplateUrl}
          download={gesatBlankFileName}
        >
          Baixar PDF vazio e editável
        </a>
      </header>
      <section className={styles.section}>
        <h2>1 – Preenchimento do servidor público municipal</h2>
        <div className={styles.grid}>
          {field("nome", "Nome")}
          {field("matricula", "Matrícula")}
          {field("cpf", "CPF")}
          {field("admissao", "Admissão", "date")}
          <Select
            id="regime"
            label="Regime"
            value={data.regime}
            onChange={(e) => set("regime", e.target.value)}
          >
            {["", "Comissionado", "Contratado", "Efetivo"].map((v) => (
              <option key={v} value={v}>
                {v || "Selecione"}
              </option>
            ))}
          </Select>
          {field("nascimento", "Data de nascimento", "date")}
          <Select
            id="sexo"
            label="Sexo"
            value={data.sexo}
            onChange={(e) => set("sexo", e.target.value)}
          >
            {["", "Feminino", "Masculino"].map((v) => (
              <option key={v} value={v}>
                {v || "Selecione"}
              </option>
            ))}
          </Select>
          <Select
            id="estadoCivil"
            label="Estado civil"
            value={data.estadoCivil}
            onChange={(e) => set("estadoCivil", e.target.value)}
          >
            {[
              "",
              "Casado",
              "Divorciado",
              "Solteiro",
              "União Estável",
              "Viúvo",
            ].map((v) => (
              <option key={v} value={v}>
                {v || "Selecione"}
              </option>
            ))}
          </Select>
          {field("cargo", "Cargo")}
          {field("funcao", "Função")}
          {field("localTrabalho", "Local de trabalho")}
          {field("secretaria", "Secretaria")}
          {field("endereco", "Endereço")}
          {field("numero", "Nº")}
          {field("bairro", "Bairro")}
          {field("complemento", "Complemento")}
          {field("contato", "Contatos")}
          {field("email", "E-mail", "email")}
        </div>
        {choice("ferias", "Tem férias agendadas nos próximos 30 dias?", [
          "nao",
          "sim",
        ])}
        <div className={styles.grid}>
          {field("feriasInicio", "Qual o período? Início", "date")}
          {field("feriasFim", "Até", "date")}
        </div>
        <p className={styles.notice}>
          <strong>ATENÇÃO:</strong> Servidores com afastamento médico superior
          ou igual a 15 dias, protocolados nos 30 dias que antecedem o início
          das férias terão o período suspenso.{" "}
          <strong>
            Após o retorno ao trabalho, será necessário agendar novo período de
            férias.
          </strong>
        </p>
        <div className={styles.grid}>
          {field("dataServidor", "Data da assinatura do servidor", "date")}
        </div>
        <p className={styles.signature}>
          Assinatura do servidor: ________________________________________
        </p>
      </section>
      <section className={styles.section}>
        <h2>2 – Preenchimento da chefia imediata</h2>
        {area(
          "descricaoFuncoes",
          "Descreva as funções exercidas pelo servidor",
          5,
        )}
        <div className={styles.grid}>
          {field("dataChefia", "Data da assinatura da chefia", "date")}
        </div>
        <p className={styles.signature}>
          Assinatura e carimbo da chefia imediata:
          ________________________________________
        </p>
      </section>
      <section className={styles.section}>
        <h2>3 – Preenchimento da GESAT/Medicina do Trabalho</h2>
        <div className={styles.columns}>
          <div>
            {choice("motivoGesat", "Motivo", motives)}
            {field("outroMotivo", "Outros: descrição")}
          </div>
          <div>
            {choice("afastado", "O servidor está afastado consecutivamente?", [
              "sim",
              "nao",
            ])}
            {field("afastadoDesde", "Desde", "date")}
            {choice("readaptado", "O servidor encontra-se readaptado?", [
              "sim",
              "nao",
            ])}
            {field("readaptadoDesde", "Desde", "date")}
          </div>
        </div>
      </section>
      <section className={styles.section}>
        <h2>Avaliação do médico do trabalho</h2>
        <h3>Dados do paciente</h3>
        {field("nomePaciente", "Nome do paciente")}
        <h3>Resultado da avaliação médica</h3>
        {area("anamnese", "Histórico (Anamnese)")}
        {area("exames", "Exames clínico e complementar (anexar resultados)")}
        <div className={styles.columns}>
          {area("diagnostico", "Diagnóstico e observações")}
          {area("cid", "CID 10")}
        </div>
        <h3>Conclusão</h3>
        <div className={styles.conclusion}>
          <div>
            {check("periodoSolicitado", "Período solicitado")}
            <div className={styles.grid}>
              {field("periodoDias", "Dias solicitados")}
              {field("periodoInicio", "A partir de", "date")}
            </div>
          </div>
          <div>
            {check("licencaConcedida", "Obteve licença")}
            <div className={styles.grid}>
              {field("licencaDias", "Dias de licença")}
              {field("licencaInicio", "De", "date")}
              {field("licencaFim", "A", "date")}
            </div>
          </div>
          <div>
            {check("licencaNegada", "Licença não concedida")}
            {area("motivoNegacao", "Motivo", 2)}
          </div>
          <div>
            {check("encaminhar", "Encaminhar para")}
            {choice("destino", "Destino", ["IPREM", "INSS", "Outro"])}
            {field("outroDestino", "Outro destino")}
          </div>
          <div>
            {check("inapto", "Inapto para a função de")}
            {field("inaptoFuncao", "Função")}
          </div>
          <div>
            {check("apto", "Apto para a função de")}
            {field("aptoFuncao", "Função")}
          </div>
          <div>
            {check("outros", "Outros")}
            {field("outrosTexto", "Observações")}
          </div>
        </div>
        <div className={styles.grid}>
          {field(
            "dataAvaliacao",
            "Data da avaliação médica e homologação do atestado médico",
            "date",
          )}
        </div>
        <p className={styles.signature}>
          Assinatura/Carimbo/CRM do médico de trabalho:
          ________________________________________
        </p>
      </section>
      <div className={styles.actions}>
        <button
          data-pdf-generate
          type="button"
          disabled={result.status === "generating"}
          onClick={generate}
        >
          {result.status === "generating" ? "Preparando PDF…" : "Gerar PDF"}
        </button>
        <div role="status" aria-live="polite">
          {result.status === "error" &&
            "Não foi possível gerar o PDF. Seus dados continuam na tela. Tente novamente."}
          {result.status === "ready" && (
            <a href={result.url} download={gesatFilledFileName}>
              Baixar PDF
            </a>
          )}
        </div>
      </div>
    </FormSurface>
  );
}
