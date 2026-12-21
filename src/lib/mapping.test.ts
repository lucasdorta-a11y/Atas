import { describe, it, expect } from "vitest";
import { suggestMapping } from "@/lib/mapping";

describe("suggestMapping", () => {
  it("mapeia colunas exatas pt-BR", () => {
    const headers = ["Processo", "Descrição do Objeto", "Fornecedor", "Valor R$", "Qtd Itens", "Vigência Final"];
    const s = suggestMapping(headers);
    expect(s.mapping.numero).toBe("Processo");
    expect(s.mapping.objeto).toBe("Descrição do Objeto");
    expect(s.mapping.fornecedor).toBe("Fornecedor");
    expect(s.mapping.valor).toBe("Valor R$");
    expect(s.mapping.quantidade).toBe("Qtd Itens");
    expect(s.mapping.data_fim).toBe("Vigência Final");
  });

  it("classifica como exact termos diretos", () => {
    const s = suggestMapping(["Processo"]);
    expect(s.confidence.numero).toBe("exact");
  });

  it("classifica como partial para substrings", () => {
    const s = suggestMapping(["Número do Processo Principal"]);
    expect(s.confidence.numero).toBe("partial");
    expect(s.mapping.numero).toBe("Número do Processo Principal");
  });

  it("retorna none para campos sem correspondência", () => {
    const s = suggestMapping(["Processo"]);
    expect(s.confidence.area).toBe("none");
  });

  it("não mapeia colunas não reconhecidas", () => {
    const s = suggestMapping(["Coluna Livre", "Processo"]);
    expect(s.unmappedHeaders).toContain("Coluna Livre");
    expect(s.byHeader["Coluna Livre"]).toBeNull();
  });

  it("desempata por peso quando dois campos competem pela mesma coluna", () => {
    // "status" é termo exato de etapa, mas "situacao" também compete via substring
    const s = suggestMapping(["Status", "Situação Atual"]);
    // etapa tem weight 80 e match exact em "status"
    expect(s.mapping.etapa).toBe("Status");
    // situacao tem weight 78, match partial em "situação atual"
    expect(s.mapping.situacao).toBe("Situação Atual");
  });

  it("mapeia link/sharepoint/url", () => {
    const s = suggestMapping(["Link do SharePoint"]);
    expect(s.mapping.link).toBe("Link do SharePoint");
    expect(s.confidence.link).toBe("partial");
  });

  it("lida com array vazio", () => {
    const s = suggestMapping([]);
    expect(s.unmappedHeaders).toEqual([]);
    expect(Object.keys(s.mapping)).toHaveLength(0);
  });

  it("ignora cabeçalhos vazios", () => {
    const s = suggestMapping(["", "  ", "Processo"]);
    expect(s.mapping.numero).toBe("Processo");
    expect(s.unmappedHeaders).toEqual(["", "  "]);
  });
});
