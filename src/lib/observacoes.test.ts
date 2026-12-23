import { describe, expect, it } from "vitest";
import { parseObservacoes, observacaoRecente, formatObservacaoResumo } from "./observacoes";

describe("parseObservacoes", () => {
  it("separa datas com ponto e barra e ordena a mais recente primeiro", () => {
    const events = parseObservacoes("08.12 Follow up jurídico 16/11,.06.11 pendência 23.11 envio 13/11 minuta");
    expect(events.map((e) => e.dataLabel)).toEqual(["08/12", "23/11", "16/11", "13/11", "06/11"]);
    expect(observacaoRecente(events)?.dataLabel).toBe("08/12");
    expect(formatObservacaoResumo(observacaoRecente(events), 80)).toMatch(/^08\/12 ·/);
  });
});
