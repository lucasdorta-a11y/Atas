/**
 * GIRO — gerar snapshot e processos diretamente da pasta consolidada.
 *
 * Excel Online > Automatizar > Novo script. Não usa bibliotecas, rede nem Node.
 * O Power Automate deve informar os JSONs ativos ANTES de qualquer rotação.
 * Nada é gravado pelo script: ele só retorna resultados já reconciliados.
 */
interface GiroAtualizacaoResultado {
  ok: boolean;
  referencia: string;
  snapshotJson: string;
  processosJson: string[];
  relatorio: string;
  totalProcessos: number;
  totalAndamento: number;
  totalContratos: number;
  totalHistorico: number;
  totalItensBase: number;
  totalBlocos: number;
  tamanhosBlocos: number[];
  valorContratado: number;
  saldoVigente: number;
  savingProposta: number;
  novasFinalizadas: number;
  registrosComCw: number;
  avisos: string[];
}

interface BaseItem {
contrato: string;
cw: string;
cwStatus: string;
item: string;
sap: string;
material: string;
fornecedorRaw: string;
fornecedor: string;
consumo: string;
vt: number;
vl: number;
vd: number;
di: DateBR;
df: DateBR;
statusVig: string;
tipoDoc: string;
compradorRaw: string;
comprador: string;
grupoRaw: string;
grupo: string;
gestor: string;
modalidade: string;
area: string;
}
interface Renewal {
contrato: string;
linkedContract: string;
cw: string;
qtdItens: number;
valorContrato: number;
fornecedor: string;
di: DateBR;
df: DateBR;
dias: number | null;
statusVig: string;
comprador: string;
area: string;
modalidade: string;
statusCW: string;
resultado: string;
decisao: string;
qtdRenovar: number;
valorAta: number;
valorRenovado: number;
observacao: string;
}
interface Negotiation {
descricao: string;
etapa: string;
sn: string;
ariba: string;
contratoTexto: string;
contratosEncontrados: string[];
contratosVinculados: string[];
qtdItens: number;
qtdContratada: number;
estimativa: number;
precoHistorico: number;
propostaInicial: number;
propostaFinal: number;
savingHist: number;
savingProp: number;
compradorRaw: string;
comprador: string;
grupoRaw: string;
grupo: string;
area: string;
modalidade: string;
di: DateBR;
df: DateBR;
prazo: string;
mes: string;
statusAta: string;
}
interface Contract { contrato: string; items: BaseItem[];
area: string;
statusVig: string;
compradorRaw: string;
comprador: string;
grupoRaw: string;
grupo: string;
gestor: string;
modalidade: string;
tipoDoc: string;
df: DateBR;
di: DateBR;
cws: string[];
cwStatuses: string[];
fornecedoresRaw: string[];
fornecedores: string[];
fornCodes: string[];
comSaldo: number;
consumido: number;
valorTotal: number;
valorDisp: number;
}
interface ContractEnrichment { lote: string; ariba: string; sh: number; sp: number; }
type GiroDictionary = { [key: string]: unknown };
type GiroNumericDictionary = { [key: string]: number };
interface PreviousSnapshot {
  referenceDate: string;
  kpis?: GiroNumericDictionary;
  evolucao?: { [key: string]: GiroNumericDictionary };
  snapshot?: PreviousSnapshot;
  previousWeek?: { referenceDate: string; kpis?: GiroNumericDictionary; evolucao?: { [key: string]: GiroNumericDictionary } };
}
interface ProcessRecord { [key: string]: string | number; }

interface WorkbookTable {
  fileName: string;
  matrix: unknown[][];
}

interface HeaderInfo {
  headerRow: number;
  map: { [key: string]: number };
  rows: unknown[][];
  preHeader: unknown[][];
}

interface DateBR {
  iso: string;
  br: string;
}

interface SupplierStat {
  area: string;
  fornecedor: string;
  qtdAtas: number;
  qtdItens: number;
  concentracaoPct: number;
  analise: string;
  _sort?: number;
}

interface BuyerAccumulator {
  name: string;
  itens: number;
  contracts: Set<string>;
}

interface SupplierAccumulator {
  fornecedor: string;
  itens: number;
  contracts: Set<string>;
}

interface ForecastBuyer {
  name: string;
  atas: number;
  itens: number;
  dates: string[];
}

/**
 * Reconcilia a base e retorna o snapshot e os blocos de Processos.
 * @param dataReferencia Data da nova referência em AAAA-MM-DD ou DD/MM/AAAA.
 * @param snapshotAnteriorJson JSON do snapshot ativo; vazio somente na primeira carga.
 * @param processosAnterioresJson Todos os blocos ativos de Processos; vazio somente na primeira carga.
 */
function main(
  workbook: ExcelScript.Workbook,
  dataReferencia: string = "",
  snapshotAnteriorJson: string = "",
  processosAnterioresJson: string[] = [],
): GiroAtualizacaoResultado {
  workbook.getApplication().calculate(ExcelScript.CalculationType.full);
  const refArg = dataReferencia;

const AREAS = ["INDIRETOS", "DIRETOS", "CAPEX"];
const BANDS = ["ate_15", "ate_30", "ate_60", "vencidas", "acima_60", "canceladas", "finalizadas"];
const BLOCK_KEYS = [
  "kpis-leitura", "valores-por-area", "saving", "top-compradores", "fornecedores",
  "evolucao", "previsao-faixas", "previsao-meses", "previsoes-cruzadas",
  "atas-concluidas", "contratos-fornecedores", "status-atas",
];
const MAX_CHUNK_CHARS = 48000;
const MONTHS = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];


function clean(value: unknown): string {
  return String(value ?? "").replace(/\u00a0/g, " ").replace(/\s+/g, " ").trim();
}

function headerNorm(value: unknown): string {
  const normalized: string = clean(value)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, " ")
    .trim();
  // A versão atual da aba Negociação renomeou a quantidade estimada.
  // Mantém compatibilidade com o cabeçalho anterior, sem confundir
  // ESTIMATIVA QTD ITENS com QTD CONTRATADA.
  return normalized === "ESTIMATIVA QTD ITENS" ? "QTD ITENS" : normalized;
}

function upper(value: unknown): string {
  return clean(value).toUpperCase();
}

function round2(n: number): number {
  return Math.round((Number(n) + Number.EPSILON) * 100) / 100;
}

function parseMoneyBR(value: unknown): number {
  const raw = clean(value);
  if (!raw || /^R?\$?\s*-?$/.test(raw) || raw.includes("#")) return 0;
  const negative = /^\s*-/.test(raw) || /^\(.*\)$/.test(raw);
  let s = raw.replace(/R\$/gi, "").replace(/%/g, "").replace(/\s/g, "");
  s = s.replace(/[^\d.,-]/g, "").replace(/-/g, "");
  if (!s) return 0;
  if (s.includes(",")) s = s.replace(/\./g, "").replace(",", ".");
  else s = s.replace(/\.(?=\d{3}(?:\D|$))/g, "");
  const n = Number(s);
  if (!Number.isFinite(n)) return 0;
  return round2(negative ? -Math.abs(n) : n);
}

function parseIntBR(value: unknown): number {
  const n = parseMoneyBR(value);
  return Number.isFinite(n) ? Math.round(n) : 0;
}

function parseDateBR(value: unknown): DateBR {
  const raw = clean(value);
  // cell() normaliza valores para texto; por isso seriais do Excel também
  // precisam ser reconhecidos depois dessa normalização.
  const serial = typeof value === "number"
    ? value
    : /^\d{5}(?:[.,]\d+)?$/.test(raw) ? Number(raw.replace(",", ".")) : NaN;
  if (Number.isFinite(serial) && serial >= 20000 && serial <= 80000) {
    const date = new Date(Math.round((serial - 25569) * 86400 * 1000));
    const iso = `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}-${String(date.getUTCDate()).padStart(2, "0")}`;
    return { iso, br: iso.split("-").reverse().join("/") };
  }
  let m = raw.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2}|\d{4})$/);
  if (m) {
    const d = Number(m[1]);
    const mo = Number(m[2]);
    let y = Number(m[3]);
    if (y < 100) y += 2000;
    if (d < 1 || d > 31 || mo < 1 || mo > 12) return { iso: "", br: "" };
    const dd = String(d).padStart(2, "0");
    const mm = String(mo).padStart(2, "0");
    return { iso: `${y}-${mm}-${dd}`, br: `${dd}/${mm}/${y}` };
  }
  m = raw.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (m) return { iso: raw, br: `${m[3]}/${m[2]}/${m[1]}` };
  return { iso: "", br: "" };
}

function daysBetween(fromIso: string, toIso: string): number | null {
  if (!fromIso || !toIso) return null;
  return Math.round((new Date(`${toIso}T00:00:00Z`).getTime() - new Date(`${fromIso}T00:00:00Z`).getTime()) / 86400000);
}

function pct(num: number, den: number): number {
  return den ? round2((num * 100) / den) : 0;
}

function areaKey(raw: unknown): string {
  const u = upper(raw);
  if (u.includes("CAPEX")) return "CAPEX";
  if (u.includes("INDIRET")) return "INDIRETOS";
  if (u.includes("DIRET")) return "DIRETOS";
  return "";
}

function areaLabel(raw: unknown): string {
  const key = areaKey(raw);
  return key === "INDIRETOS" ? "Indiretos" : key === "DIRETOS" ? "Diretos" : key === "CAPEX" ? "CAPEX" : "Não informado";
}

function stripCode(raw: unknown): string {
  return clean(raw).replace(/\s*\([A-Z]?\d+\)\s*$/i, "").trim();
}

function normBuyer(raw: unknown): string {
  const value = stripCode(raw).toUpperCase();
  if (!value) return "";
  if (["FABIO LUIS", "FÁBIO LUIS", "FABIO LUÍS"].includes(value)) return "FÁBIO LUÍS";
  if (value === "LUCAS MAIA VICENTINI") return "LUCAS VICENTINI";
  return value;
}

function normModalidade(raw: unknown): string {
  const original = clean(raw).replace(/\s*\(\d+\)\s*$/, "").trim();
  const u = upper(original);
  if (!u) return "Não informada";
  if (u.includes("ATO CONVOCAT")) return "Ato Convocatório";
  if (u.includes("COTA") && u.includes("SIMPLIF")) return "Cotação Simplificada";
  if (u.includes("DISPENSA")) return "Dispensa";
  if (u.includes("EXCLUSIV")) return "Exclusividade";
  if (u.includes("INEXIG") || u.includes("INEXIB")) return "Inexigibilidade";
  if (u.includes("CATÁLOGO") || u.includes("CATALOGO")) return "Ata / Catálogo";
  return original;
}

function normGrupo(raw: unknown): string {
  const base = clean(raw).replace(/\s*\(\d+\)\s*$/, "").replace(/\s+/g, " ").trim().toUpperCase();
  if (!base) return "Não classificado";
  if (base.startsWith("ALMOXATIFADO") || base.startsWith("ALMOXARIFADO")) return "ALMOXARIFADO TÉCNICO";
  if (base.startsWith("ALIMENTOS PARA ANIMA")) return "ALIMENTOS PARA ANIMAIS";
  if (base.startsWith("ANIMAIS E ACESSORIOS")) return "ANIMAIS E ACESSÓRIOS";
  if (base.startsWith("AUX. DE PRODU") || base.startsWith("AUXILIAR DE PRODU") || base === "MATERIAL AUXILIAR DE PRODUÇÃO") return "AUXILIAR DE PRODUÇÃO";
  if (base.startsWith("MATERIAIS AUX CRITIC")) return "MATERIAIS AUX. CRÍTICOS";
  if (base.startsWith("CONSTR.CV")) return "CONSTRUÇÃO CIVIL / MARCENARIA";
  if (base.startsWith("CONSUMÍVEL DE PRODU") || base.startsWith("CONSUMIVEL DE PRODU")) return base.includes("REAGENTE") ? "CONSUMÍVEIS / REAGENTES CONTROLADOS" : "CONSUMÍVEL DE PRODUÇÃO";
  if (base.startsWith("ELETRICA / AUTOMA")) return "ELÉTRICA / AUTOMAÇÃO";
  if (base.startsWith("EMBALAG")) return "EMBALAGENS E ACONDICIONAMENTO";
  if (base.startsWith("EPI E EPC")) return "EPI E EPC";
  if (base.startsWith("FERRAMENTAS MANUAIS")) return "FERRAMENTAS MANUAIS";
  if (base.startsWith("FERTILIZANTES E DEFE")) return "FERTILIZANTES E DEFENSIVOS";
  if (base.startsWith("FLORES,PLANTAS")) return "FLORES, PLANTAS E SEMENTES";
  if (base.startsWith("INSUMOS CLINICOS")) return "INSUMOS CLÍNICOS E DIAGNÓSTICOS";
  if (base.startsWith("INSUMOS HOSP")) return "INSUMOS HOSPITALARES";
  if (base.startsWith("INSUMOS PARA FAZENDA")) return "INSUMOS PARA FAZENDA";
  if (base.startsWith("MATERIA PRIMA") || base.startsWith("MATÉRIA PRIMA")) return "MATÉRIA-PRIMA";
  if (base.startsWith("MATERIAIS DE ESCRITO")) return "MATERIAIS DE ESCRITÓRIO";
  if (base.startsWith("MATERIAIS E EQUIPAME")) return "MATERIAIS E EQUIPAMENTOS LAB.";
  if (base.startsWith("MATERIAIS ESTUDOS CL")) return "MATERIAIS ESTUDOS CLÍNICOS";
  if (base.startsWith("PECAS DE VEICULOS")) return "PEÇAS DE VEÍCULOS";
  if (base.startsWith("REAGENTE CONTROLAD") || base.startsWith("REAGENTES CONTROLAD")) return "REAGENTES CONTROLADOS";
  if (base.startsWith("REAGENTE CONSUMO") || base.startsWith("REAGENTES CONSUMO")) return base.includes("AUXILIAR") ? "REAGENTES E AUX. PRODUÇÃO" : "REAGENTES DE CONSUMO";
  if (base.startsWith("SERVICOS DE MANUTENC")) return "SERVIÇOS DE MANUTENÇÃO";
  if (base.startsWith("SUPRIMENTOS DE INFOR")) return "SUPRIMENTOS DE INFORMÁTICA";
  if (base.startsWith("TINTAS / ABRASIVOS")) return "TINTAS E ABRASIVOS";
  if (base === "MOBILIARIO") return "MOBILIÁRIO";
  return base;
}

function normTipoDocSap(raw: unknown): string {
  const u = upper(raw);
  if (!u) return "";
  if (u.includes("QTD") || u.includes("QUANT")) return "Por Quantidade";
  if (u.includes("VALOR")) return "Por Valor";
  return clean(raw);
}

function dictionaryFromEntries<T>(entries: [string, T][]): { [key: string]: T } {
  const result: { [key: string]: T } = {};
  for (const entry of entries) result[entry[0]] = entry[1];
  return result;
}
function flattenRows<T>(rows: T[][]): T[] {
  const result: T[] = [];
  for (const row of rows) {
    for (const value of row) result.push(value);
  }
  return result;
}
function compact(obj: ProcessRecord): ProcessRecord {
  return dictionaryFromEntries(
    Object.entries(obj)
      .filter(([, v]) => v !== null && v !== undefined && v !== "" && v !== 0)
      .map(([k, v]) => [k, typeof v === "string" ? v.replace(/</g, "‹").replace(/>/g, "›") : v]),
  );
}


function makeHeader(table: WorkbookTable, required: string[]): HeaderInfo {
  const req = required.map((value) => headerNorm(value));
  const headerRow = table.matrix.findIndex((row) => {
    const cells = new Set<string>(row.map((value) => headerNorm(value)));
    return req.every((name) => cells.has(name));
  });
  if (headerRow < 0) throw new Error(`Cabeçalho não reconhecido em ${table.fileName}: ${required.join(", ")}`);
  const map: { [key: string]: number } = {};
  table.matrix[headerRow].forEach((cell, index) => {
    const key = headerNorm(cell);
    if (key && map[key] === undefined) map[key] = index;
  });
  return { headerRow, map, rows: table.matrix.slice(headerRow + 1), preHeader: table.matrix.slice(0, headerRow) };
}

function cell(row: unknown[], map: { [key: string]: number }, name: string): string {
  const index = map[headerNorm(name)];
  if (index === undefined) return "";
  const value: unknown = row[index];
  // Preserva os decimais de números nativos do Excel na leitura pt-BR.
  return typeof value === "number" ? String(value).replace(".", ",") : clean(value);
}

function cellStartsWith(row: unknown[], map: { [key: string]: number }, prefix: string): string {
  const needle = headerNorm(prefix);
  const keys = Object.keys(map);
  for (let i = 0; i < keys.length; i++) {
    const key = keys[i];
    if (key === needle || key.indexOf(needle + " ") === 0) {
      const value: unknown = row[map[key]];
      return typeof value === "number" ? String(value).replace(".", ",") : clean(value);
    }
  }
  return "";
}



  // Lê somente valores; abas sem conteúdo não entram no reconhecimento.
  const tables: WorkbookTable[] = workbook.getWorksheets().map((sheet) => {
    const used = sheet.getUsedRange(true);
    const values = used ? used.getValues() : [];
    for (let rowIndex = 0; rowIndex < values.length; rowIndex++) {
      for (let columnIndex = 0; columnIndex < values[rowIndex].length; columnIndex++) {
        const value = values[rowIndex][columnIndex];
        if (typeof value === "string" && /^#(?:DIV\/0!|N\/A|NAME\?|NULL!|NUM!|REF!|VALUE!|SPILL!|CALC!|BUSY!)$/i.test(value.trim())) {
          throw new Error(`Erro de fórmula em ${sheet.getName()}, linha ${rowIndex + 1}, coluna ${columnIndex + 1}: ${value}`);
        }
      }
    }
    const matrix = values.filter((row) => row.some((value) => clean(value) !== ""));
    return { fileName: sheet.getName(), matrix };
  }).filter((table) => table.matrix.length > 0);

  let negTable: WorkbookTable | undefined;
  let renTable: WorkbookTable | undefined;
  let baseTable: WorkbookTable | undefined;
  for (const table of tables) {
    const top = headerNorm(flattenRows(table.matrix.slice(0, 35)).join(" "));
    if (top.includes("DESCRICAO DOS LOTES ATAS") && top.includes("N PROJETO ARIBA")) negTable = table;
    else if (top.includes("COD SAP") && top.includes("VALOR TOTAL") && top.includes("NIVEL DE CONSUMO QTD")) baseTable = table;
    else if (top.includes("DECISAO COMPRADOR") && top.includes("STATUS CW") && top.includes("QTD DE ITENS A RENOVAR")) renTable = table;
  }
  if (!negTable || !renTable || !baseTable || new Set<WorkbookTable | undefined>([negTable, renTable, baseTable]).size !== 3) {
    throw new Error("Não foi possível distinguir as três abas: Negociação, Renovação e Base - Controle de Contratos.");
  }

const neg = makeHeader(negTable, ["DESCRIÇÃO DOS LOTES ATAS", "QTD ITENS", "N° PROJETO ARIBA", "N° CONTRATO"]);
const ren = makeHeader(renTable, ["CONTRATO", "CW", "STATUS CW", "DECISÃO COMPRADOR"]);
const base = makeHeader(baseTable, ["CW", "Contrato", "Cód SAP", "Valor total", "Área"]);

function findReference() {
  if (refArg) {
    const parsed = parseDateBR(refArg);
    if (!parsed.iso) throw new Error("dataReferencia deve estar em AAAA-MM-DD ou DD/MM/AAAA");
    return parsed.iso;
  }
  for (const source of [base, ren]) {
    for (const row of source.preHeader) {
      for (const value of row) {
        const parsed = parseDateBR(value);
        if (parsed.iso) return parsed.iso;
      }
    }
  }
  throw new Error("Data de referência não localizada. Informe dataReferencia em AAAA-MM-DD.");
}
const referenceDate = findReference();

// ---------- Base de contratos: itens e índices ----------
const baseItems: BaseItem[] = [];
for (const row of base.rows) {
  const contrato = cell(row, base.map, "Contrato");
  if (!/^\d+$/.test(contrato)) continue;
  const vt = parseMoneyBR(cell(row, base.map, "Valor total"));
  const vl = parseMoneyBR(cell(row, base.map, "Valor liberado"));
  const vdRaw = cell(row, base.map, "Valor Disponivel");
  const vd = vdRaw ? parseMoneyBR(vdRaw) : Math.max(0, round2(vt - vl));
  const nivel = upper(cell(row, base.map, "NIVEL DE CONSUMO QTD"));
  const qtdPrev = parseMoneyBR(cell(row, base.map, "Quantidade prevista"));
  const qtdAberto = parseMoneyBR(cell(row, base.map, "Meta de quantidade em aberto"));
  const consumo = nivel.includes("CONSUMIDO") ? "CONSUMIDO" : nivel.includes("SALDO") ? "COM SALDO" : qtdPrev > 0 && qtdAberto <= 0 ? "CONSUMIDO" : "COM SALDO";
  baseItems.push({
    contrato,
    cw: cell(row, base.map, "CW"),
    cwStatus: cell(row, base.map, "Status do CW"),
    item: cell(row, base.map, "Item"),
    sap: cell(row, base.map, "Cód SAP"),
    material: cell(row, base.map, "Material"),
    fornecedorRaw: cell(row, base.map, "Fornecedor"),
    fornecedor: stripCode(cell(row, base.map, "Fornecedor")),
    consumo,
    vt,
    vl,
    vd,
    di: parseDateBR(cell(row, base.map, "Válido desde")),
    df: parseDateBR(cell(row, base.map, "Válido até")),
    statusVig: upper(cell(row, base.map, "Status Vigência")),
    tipoDoc: normTipoDocSap(cell(row, base.map, "Descr,tp,doc,compras")),
    compradorRaw: cell(row, base.map, "Comprador"),
    comprador: normBuyer(cell(row, base.map, "Comprador")),
    grupoRaw: cell(row, base.map, "Grupo de mercadorias"),
    grupo: normGrupo(cell(row, base.map, "Grupo de mercadorias")),
    gestor: cell(row, base.map, "Gestor do Contrato"),
    modalidade: normModalidade(cell(row, base.map, "Modalidade")),
    area: areaKey(cell(row, base.map, "Área")),
  });
}

const contracts = new Map<string, Contract>();
const cwIndex = new Map<string, Set<string>>();
for (const item of baseItems) {
  if (!contracts.has(item.contrato)) contracts.set(item.contrato, { contrato: item.contrato, items: [] } as Contract);
  contracts.get(item.contrato).items.push(item);
  if (item.cw) {
    if (!cwIndex.has(item.cw)) cwIndex.set(item.cw, new Set<string>());
    cwIndex.get(item.cw).add(item.contrato);
  }
}

function dominantArea(items: BaseItem[]): string {
  const counts = new Map<string, number>();
  for (const item of items) counts.set(item.area, (counts.get(item.area) || 0) + 1);
  return [...Array.from(counts.entries())].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]?.[0] || "";
}

function contractStatus(items: BaseItem[]): string {
  const statuses = new Set<string>(items.map((x) => x.statusVig).filter((value) => Boolean(value)));
  if (statuses.has("VENCIDO")) return "VENCIDO";
  if (statuses.has("RENOVAR")) return "RENOVAR";
  if (statuses.has("VÁLIDO")) return "VÁLIDO";
  return "";
}

for (const contract of Array.from(contracts.values())) {
  const first = contract.items[0];
  contract.area = dominantArea(contract.items);
  contract.statusVig = contractStatus(contract.items);
  contract.df = contract.items.find((x: BaseItem) => x.df.iso)?.df || { iso: "", br: "" };
  contract.di = contract.items.find((x: BaseItem) => x.di.iso)?.di || { iso: "", br: "" };
  contract.cws = [...Array.from(new Set<string>(contract.items.map((x: BaseItem) => x.cw).filter((value) => Boolean(value))))];
  contract.cwStatuses = [...Array.from(new Set<string>(contract.items.map((x: BaseItem) => x.cwStatus).filter((value) => Boolean(value))))];
  contract.fornecedoresRaw = [...Array.from(new Set<string>(contract.items.map((x: BaseItem) => x.fornecedorRaw).filter((value) => Boolean(value))))];
  contract.fornecedores = [...Array.from(new Set<string>(contract.items.map((x: BaseItem) => x.fornecedor).filter((value) => Boolean(value))))];
  contract.fornCodes = contract.fornecedoresRaw.map((x: string) => x.match(/\((\d+)\)\s*$/)?.[1] || "").filter((value) => Boolean(value));
  contract.compradorRaw = first.compradorRaw;
  contract.comprador = first.comprador;
  contract.grupoRaw = first.grupoRaw;
  contract.grupo = first.grupo;
  contract.gestor = first.gestor;
  contract.modalidade = first.modalidade;
  contract.tipoDoc = first.tipoDoc;
  contract.comSaldo = contract.items.filter((x: BaseItem) => x.consumo === "COM SALDO").length;
  contract.consumido = contract.items.filter((x: BaseItem) => x.consumo === "CONSUMIDO").length;
  contract.valorTotal = round2(contract.items.reduce((s: number, x: BaseItem) => s + x.vt, 0));
  contract.valorDisp = round2(contract.items.reduce((s: number, x: BaseItem) => s + x.vd, 0));
}

// ---------- Renovação: vínculo por contrato, com CW como fallback ----------
const renewals: Renewal[] = [];
let renewalCwFallback = 0;
let renewalUnmatched = 0;
for (const row of ren.rows) {
  const contrato = cell(row, ren.map, "CONTRATO");
  if (!contrato) continue;
  const cw = cell(row, ren.map, "CW");
  let linkedContract = contracts.has(contrato) ? contrato : "";
  if (!linkedContract && cw && cwIndex.get(cw)?.size === 1) {
    linkedContract = [...Array.from(cwIndex.get(cw))][0];
    renewalCwFallback++;
  }
  if (!linkedContract) renewalUnmatched++;
  const df = parseDateBR(cell(row, ren.map, "VALIDO ATÉ"));
  const diasPlanilha = parseIntBR(cell(row, ren.map, "DIAS VIGÊNCIA"));
  const diasData = daysBetween(referenceDate, df.iso);
  renewals.push({
    contrato,
    linkedContract,
    cw,
    qtdItens: parseIntBR(cell(row, ren.map, "QTD ITENS ATUAIS")),
    valorContrato: parseMoneyBR(cell(row, ren.map, "VALOR DO CONTRATO")),
    fornecedor: cell(row, ren.map, "FORNECEDOR"),
    di: parseDateBR(cell(row, ren.map, "VÁLIDO DESDE")),
    df,
    dias: Number.isFinite(diasData) ? diasData : diasPlanilha,
    statusVig: upper(cell(row, ren.map, "STATUS VIGÊNCIA")),
    comprador: cell(row, ren.map, "COMPRADOR ORIGINAL"),
    area: areaKey(cell(row, ren.map, "AREA")),
    modalidade: cell(row, ren.map, "MODALIDADE ORIGINAL"),
    statusCW: upper(cell(row, ren.map, "STATUS CW")),
    resultado: upper(cell(row, ren.map, "RESULTADO STATUS RENOVAÇÃO")),
    decisao: upper(cell(row, ren.map, "DECISÃO COMPRADOR")),
    qtdRenovar: parseIntBR(cell(row, ren.map, "QTD DE ITENS A RENOVAR")),
    valorAta: parseMoneyBR(cell(row, ren.map, "VALOR DA ATA")),
    valorRenovado: parseMoneyBR(cell(row, ren.map, "VALOR RENOVADO")),
    observacao: cellStartsWith(row, ren.map, "OBSERVAÇÕES"),
  });
}

function renewalIsActive(r: Renewal): boolean {
  return r.statusCW !== "RENOVADO" && !r.decisao.includes("NÃO RENOVAR") && !r.decisao.includes("NAO RENOVAR");
}
const activeRenewalContracts = new Set<string>(renewals.filter((value) => renewalIsActive(value)).map((r) => r.linkedContract || r.contrato));

// ---------- Negociação: andamento, histórico, saving e chaves Ariba/contrato ----------
const negotiations: Negotiation[] = [];
for (const row of neg.rows) {
  const descricao = cell(row, neg.map, "DESCRIÇÃO DOS LOTES ATAS");
  if (!descricao) continue;
  const etapa = cell(row, neg.map, "ETAPA ATUAL") || "EM PREPARAÇÃO";
  const eu = upper(etapa);
  const sn = eu.includes("FINALIZ") ? "concluido" : eu.includes("CANCEL") ? "cancelado" : "";
  const contratoTexto = cell(row, neg.map, "N° CONTRATO");
  const contratosEncontrados = contratoTexto.match(/\d{7,}/g) || [];
  const contratosVinculados = contratosEncontrados.filter((ct) => contracts.has(ct));
  const ariba = cell(row, neg.map, "N° PROJETO ARIBA");
  const rawBuyer = cell(row, neg.map, "COMPRADOR");
  const rawCat = cell(row, neg.map, "CATEGORIA");
  negotiations.push({
    descricao,
    etapa,
    sn,
    ariba,
    contratoTexto,
    contratosEncontrados,
    contratosVinculados,
    qtdItens: parseIntBR(cell(row, neg.map, "QTD ITENS")),
    qtdContratada: parseIntBR(cell(row, neg.map, "QTD CONTRATADA")),
    estimativa: parseMoneyBR(cell(row, neg.map, "ESTIMATIVA VALOR TOTAL")),
    precoHistorico: parseMoneyBR(cell(row, neg.map, "PREÇO HISTÓRICO")),
    propostaInicial: parseMoneyBR(cell(row, neg.map, "PROPOSTA INICIAL")),
    propostaFinal: parseMoneyBR(cell(row, neg.map, "PROPOSTA FINAL")),
    savingHist: parseMoneyBR(cell(row, neg.map, "REDUÇÃO HISTÓRICO")),
    savingProp: parseMoneyBR(cell(row, neg.map, "REDUÇÃO PROPOSTA INICIAL")),
    compradorRaw: rawBuyer,
    comprador: normBuyer(rawBuyer),
    grupoRaw: rawCat,
    grupo: normGrupo(rawCat),
    area: areaKey(cell(row, neg.map, "AREA")),
    modalidade: normModalidade(cell(row, neg.map, "MODALIDADE")),
    di: parseDateBR(cell(row, neg.map, "DATA DE INICIO")),
    df: parseDateBR(cell(row, neg.map, "ESTIMATIVA DE CONCLUSÃO")),
    prazo: cell(row, neg.map, "PRAZO CONCLUSÃO"),
    mes: cell(row, neg.map, "ESTIMATIVA MÊS CONCLUSÃO"),
    statusAta: cell(row, neg.map, "STATUS DA ATA"),
  });
}
const activeNegotiations = negotiations.filter((x) => !x.sn);
const finalizedNegotiations = negotiations.filter((x) => x.sn === "concluido");
const cancelledNegotiations = negotiations.filter((x) => x.sn === "cancelado");

const contractEnrich = new Map<string, ContractEnrichment>();
for (const n of negotiations) {
  for (const ct of n.contratosVinculados) {
    contractEnrich.set(ct, { lote: n.descricao, ariba: n.ariba, sh: n.savingHist, sp: n.savingProp });
  }
}

// ---------- Classificação dos contratos para os KPIs ----------
const metricSets: { [key: string]: { [category: string]: Contract[] } } = dictionaryFromEntries(AREAS.map((a) => [a, { concluidas: [] as Contract[], aVencer: [] as Contract[], vencidas: [] as Contract[] }]));
function cwEncerrado(contract: Contract): boolean {
  const statuses = (contract.cwStatuses || []).map((value) => upper(value)).join(" ");
  return statuses.indexOf("CANCEL") >= 0 || statuses.indexOf("FECHADO") >= 0;
}

for (const contract of Array.from(contracts.values())) {
  let category = "";
  const emRenovacaoAtiva = activeRenewalContracts.has(contract.contrato) && !cwEncerrado(contract);
  if (contract.statusVig === "VENCIDO") category = "vencidas";
  else if (contract.statusVig === "RENOVAR" || emRenovacaoAtiva) category = "aVencer";
  else if (contract.statusVig === "VÁLIDO") category = "concluidas";
  else {
    const days = daysBetween(referenceDate, contract.df.iso);
    if (days !== null && days < 0) category = emRenovacaoAtiva ? "aVencer" : "vencidas";
    else if (days !== null && days <= 100) category = "aVencer";
    else category = "concluidas";
  }
  if (metricSets[contract.area]) metricSets[contract.area][category].push(contract);
}

function distinctItems(contractList: Contract[]): number {
  const keys = new Set<string>();
  for (const contract of contractList) {
    for (const item of contract.items) keys.add(item.sap ? `SAP:${item.sap}` : `ITEM:${item.contrato}:${item.item}`);
  }
  return keys.size;
}

function emptyAreaEvolution() {
  return {
    concluidasAtas: 0, concluidasItens: 0, andamentoAtas: 0, andamentoItens: 0,
    saldoItens: 0, semSaldoItens: 0, vencidasAtas: 0, vencidasItens: 0,
    aVencerAtas: 0, aVencerItens: 0,
  };
}

const evolucao: { [key: string]: GiroNumericDictionary } = dictionaryFromEntries(AREAS.map((a) => [a, emptyAreaEvolution()]));
for (const area of AREAS) {
  const sets = metricSets[area];
  const validItems = flattenRows(sets.concluidas.map((c) => c.items));
  const andamento = activeNegotiations.filter((n) => n.area === area);
  evolucao[area] = {
    concluidasAtas: sets.concluidas.length,
    concluidasItens: distinctItems(sets.concluidas),
    andamentoAtas: andamento.length,
    andamentoItens: andamento.reduce((s, n) => s + n.qtdItens, 0),
    saldoItens: validItems.filter((x) => x.consumo === "COM SALDO").length,
    semSaldoItens: validItems.filter((x) => x.consumo === "CONSUMIDO").length,
    vencidasAtas: sets.vencidas.length,
    vencidasItens: distinctItems(sets.vencidas),
    aVencerAtas: sets.aVencer.length,
    aVencerItens: distinctItems(sets.aVencer),
  };
}

const kpis = {
  concluidasAtas: AREAS.reduce((s, a) => s + evolucao[a].concluidasAtas, 0),
  concluidasItens: AREAS.reduce((s, a) => s + evolucao[a].concluidasItens, 0),
  andamentoAtas: activeNegotiations.length,
  andamentoItens: activeNegotiations.reduce((s, n) => s + n.qtdItens, 0),
  saldoItens: AREAS.reduce((s, a) => s + evolucao[a].saldoItens, 0),
  consumidoItens: AREAS.reduce((s, a) => s + evolucao[a].semSaldoItens, 0),
  aVencerAtas: AREAS.reduce((s, a) => s + evolucao[a].aVencerAtas, 0),
  aVencerItens: AREAS.reduce((s, a) => s + evolucao[a].aVencerItens, 0),
  vencidasAtas: AREAS.reduce((s, a) => s + evolucao[a].vencidasAtas, 0),
  vencidasItens: AREAS.reduce((s, a) => s + evolucao[a].vencidasItens, 0),
};

// ---------- Valores, saving, compradores e fornecedores ----------
const valueAreas: { [key: string]: GiroNumericDictionary } = {};
for (const area of AREAS) {
  const items = baseItems.filter((x) => x.area === area);
  const finals = finalizedNegotiations.filter((x) => x.area === area);
  const valorSaving = round2(finals.reduce((s, n) => s + n.propostaFinal, 0));
  const savingHist = round2(finals.reduce((s, n) => s + n.savingHist, 0));
  const savingProp = round2(finals.reduce((s, n) => s + n.savingProp, 0));
  valueAreas[area] = {
    valor: round2(items.reduce((s, x) => s + x.vt, 0)),
    valorSaving,
    savingHist,
    savingProp,
    reducaoHistPct: pct(savingHist, valorSaving),
    reducaoPropPct: pct(savingProp, valorSaving),
    saldoDisponivel: round2(items.filter((x) => x.statusVig !== "VENCIDO").reduce((s, x) => s + x.vd, 0)),
  };
}
const savingTotal: { valor: null; valorSaving: number; savingHist: number; savingProp: number; reducaoHistPct: number; reducaoPropPct: number } = {
  valor: null,
  valorSaving: round2(AREAS.reduce((s, a) => s + valueAreas[a].valorSaving, 0)),
  savingHist: round2(AREAS.reduce((s, a) => s + valueAreas[a].savingHist, 0)),
  savingProp: round2(AREAS.reduce((s, a) => s + valueAreas[a].savingProp, 0)),
  reducaoHistPct: pct(AREAS.reduce((s, a) => s + valueAreas[a].savingHist, 0), AREAS.reduce((s, a) => s + valueAreas[a].valorSaving, 0)),
  reducaoPropPct: pct(AREAS.reduce((s, a) => s + valueAreas[a].savingProp, 0), AREAS.reduce((s, a) => s + valueAreas[a].valorSaving, 0)),
};

const topCompradores: GiroDictionary = {};
for (const area of AREAS) {
  const byBuyer = new Map<string, BuyerAccumulator>();
  for (const item of baseItems.filter((x) => x.area === area)) {
    const key = item.comprador || "NÃO INFORMADO";
    if (!byBuyer.has(key)) byBuyer.set(key, { name: key, itens: 0, contracts: new Set<string>() });
    const stat = byBuyer.get(key);
    stat.itens++;
    stat.contracts.add(item.contrato);
  }
  const totalAtasArea = [...Array.from(contracts.values())].filter((c) => c.area === area).length;
  const buyers = [...Array.from(byBuyer.values())]
    .map((x) => ({ name: x.name, itens: x.itens, atas: x.contracts.size, totalAtasArea }))
    .sort((a, b) => b.itens - a.itens || b.atas - a.atas || a.name.localeCompare(b.name))
    .slice(0, 5);
  topCompradores[area] = { area, totalAtasArea, topAtas: buyers.length, buyers };
}

function supplierStats(items: BaseItem[], area: string): SupplierStat[] {
  const bySupplier = new Map<string, SupplierAccumulator>();
  for (const item of items) {
    if (!item.fornecedorRaw) continue;
    if (!bySupplier.has(item.fornecedorRaw)) bySupplier.set(item.fornecedorRaw, { fornecedor: item.fornecedorRaw, itens: 0, contracts: new Set<string>() });
    const stat = bySupplier.get(item.fornecedorRaw);
    stat.itens++;
    stat.contracts.add(item.contrato);
  }
  return [...Array.from(bySupplier.values())].map((x) => {
    const concentracaoPct = pct(x.itens, items.length);
    return {
      area,
      fornecedor: x.fornecedor,
      qtdAtas: x.contracts.size,
      qtdItens: x.itens,
      concentracaoPct,
      analise: concentracaoPct >= 15 ? "Alta Concentração" : concentracaoPct >= 5 ? "Volume Médio" : "Pulverizado",
      _sort: x.itens,
    };
  }).sort((a, b) => b._sort - a._sort || b.qtdAtas - a.qtdAtas || a.fornecedor.localeCompare(b.fornecedor));
}

const fornecedores: { [key: string]: SupplierStat[] } = {};
for (const area of AREAS) {
  fornecedores[area] = supplierStats(baseItems.filter((x) => x.area === area), area).slice(0, 5).map(({ _sort, ...x }) => x);
}
const generalSuppliers = supplierStats(baseItems, "GERAL");
const fornecedoresGeral = generalSuppliers.slice(0, 4).map(({ _sort, ...x }) => x);
if (generalSuppliers.length > 4) {
  const others = generalSuppliers.slice(4);
  const qtdItens = others.reduce((s, x) => s + x.qtdItens, 0);
  const concentracaoPct = pct(qtdItens, baseItems.length);
  fornecedoresGeral.push({
    area: "GERAL",
    fornecedor: "OUTROS FORNECEDORES",
    qtdAtas: others.reduce((s, x) => s + x.qtdAtas, 0),
    qtdItens,
    concentracaoPct,
    analise: concentracaoPct >= 15 ? "Alta Concentração" : concentracaoPct >= 5 ? "Volume Médio" : "Pulverizado",
  });
}

// ---------- Previsões por faixa e por mês ----------
const previsoes: { [key: string]: { [key: string]: { atas: number; itens: number; buyers: { name: string; atas: number; itens: number; prazoConclusao: string | null }[] } } } = dictionaryFromEntries(BANDS.map((band) => [band, dictionaryFromEntries(AREAS.map((area) => [area, { atas: 0, itens: 0, buyers: [] as { name: string; atas: number; itens: number; prazoConclusao: string | null }[] }]))]));
const forecastBuyerMaps = new Map<string, Map<string, ForecastBuyer>>();
function forecastBand(n: Negotiation): string {
  if (n.sn === "concluido") return "finalizadas";
  if (n.sn === "cancelado") return "canceladas";
  const p = upper(n.prazo);
  if (p.includes("15")) return "ate_15";
  if (p.includes("30")) return "ate_30";
  if (p.includes("60") && !p.includes("ACIMA")) return "ate_60";
  if (p.includes("ACIMA")) return "acima_60";
  if (p.includes("VENCIDA")) return "vencidas";
  return "vencidas";
}
for (const n of negotiations) {
  const band = forecastBand(n);
  if (!previsoes[band] || !previsoes[band][n.area]) continue;
  const target = previsoes[band][n.area];
  target.atas++;
  target.itens += n.qtdItens;
  const key = `${band}|${n.area}`;
  if (!forecastBuyerMaps.has(key)) forecastBuyerMaps.set(key, new Map<string, ForecastBuyer>());
  const byBuyer = forecastBuyerMaps.get(key);
  const buyerKey = n.compradorRaw || "NÃO INFORMADO";
  if (!byBuyer.has(buyerKey)) byBuyer.set(buyerKey, { name: buyerKey, atas: 0, itens: 0, dates: [] });
  const buyer = byBuyer.get(buyerKey);
  buyer.atas++;
  buyer.itens += n.qtdItens;
  if (n.df.iso) buyer.dates.push(n.df.iso);
}
for (const band of BANDS) {
  for (const area of AREAS) {
    const byBuyer = forecastBuyerMaps.get(`${band}|${area}`) || new Map<string, ForecastBuyer>();
    previsoes[band][area].buyers = [...Array.from(byBuyer.values())]
      .map((x) => ({
        name: x.name,
        atas: x.atas,
        itens: x.itens,
        prazoConclusao: x.dates.sort()[0] || null,
      }))
      .sort((a, b) => b.itens - a.itens || b.atas - a.atas || a.name.localeCompare(b.name));
  }
}

const futureMonthKeys = new Set<string>();
for (const n of activeNegotiations) {
  if (n.df.iso && n.df.iso >= referenceDate) futureMonthKeys.add(n.df.iso.slice(0, 7));
}
const refMonth = referenceDate.slice(0, 7);
for (let i = 0; i < 3; i++) {
  const d = new Date(`${refMonth}-01T00:00:00Z`);
  d.setUTCMonth(d.getUTCMonth() + i);
  futureMonthKeys.add(`${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`);
}
const monthKeys = [...Array.from(futureMonthKeys)].sort();
const previsaoMeses: GiroDictionary = {};
for (const area of AREAS) {
  const rows = monthKeys.map((key) => {
    const matching = activeNegotiations.filter((n) => n.area === area && n.df.iso && n.df.iso >= referenceDate && n.df.iso.startsWith(key));
    const [year, month] = key.split("-").map((value) => Number(value));
    return { label: `${MONTHS[month - 1]}/${year}`, month, year, atas: matching.length, itens: matching.reduce((s, n) => s + n.qtdItens, 0) };
  });
  const expired = activeNegotiations.filter((n) => n.area === area && (!n.df.iso || n.df.iso < referenceDate));
  rows.push({ label: "Vencida/Sem Previsão", month: null, year: null, atas: expired.length, itens: expired.reduce((s, n) => s + n.qtdItens, 0) });
  previsaoMeses[area] = { rows };
}

// ---------- Status de renovações ----------
const statusAtas: GiroDictionary = {};
for (const area of AREAS) {
  const rows = renewals.filter((r) => r.area === area);
  const verificar = rows.filter((r) => (r.resultado || "").indexOf("VERIFICAR") >= 0);
  const canceladas = rows.filter((r) => (r.resultado || "").indexOf("CANCEL") >= 0);
  const renovadas = rows.filter((r) => r.resultado === "RENOVADO");
  const andamento = rows.filter((r) => (r.resultado || "").indexOf("EM RENOVA") >= 0);
  const ate15 = rows.filter((r) => {
    const res = r.resultado || "";
    if (res.indexOf("VERIFICAR") >= 0 || res.indexOf("CANCEL") >= 0 || res === "RENOVADO") return false;
    return r.dias !== null && r.dias >= 0 && r.dias <= 15;
  });
  const priorities = ate15
    .sort((a, b) => (a.df.iso || "9999").localeCompare(b.df.iso || "9999"))
    .map((r) => ({
      contrato: r.contrato,
      vencimento: r.df.iso || null,
      comprador: normBuyer(r.comprador) || null,
      situacao: r.resultado || r.statusCW || r.decisao || "A INICIAR",
      modalidade: r.modalidade || null,
      valorContrato: r.valorContrato,
      atencao: null,
      statusCW: r.statusCW || null,
      resultado: r.resultado || null,
      decisao: r.decisao || null,
    }));
  const inProgress = andamento[0];
  statusAtas[area] = {
    area,
    layout: "renovacoes",
    baseDate: referenceDate,
    titulo: `${area} | Status de Renovações`,
    subtitulo: "Carteira em alerta de 100 dias | Atas a renovar",
    total: rows.length,
    vigentes: null,
    vencidas: verificar.length + canceladas.length,
    ate15: ate15.length,
    de16a30: null,
    aRenovar: null,
    totalRenovar: rows.length,
    emAndamento: andamento.length,
    concluidas: renovadas.length,
    fechadas: canceladas.length,
    emAndamentoLista: andamento.map((r) => ({
      contrato: r.contrato,
      fornecedor: r.fornecedor || null,
      comprador: normBuyer(r.comprador) || null,
      vencimento: r.df.iso || null,
      dias: r.dias,
      statusCW: r.statusCW || null,
      resultado: r.resultado || null,
      decisao: r.decisao || null,
      modalidade: r.modalidade || null,
      valorContrato: r.valorContrato,
      motivo: r.observacao || null,
      atencao: (r.resultado || "").indexOf("VERIFICAR") >= 0 ? "Jurídico" : null,
    })),
    concluidasLista: renovadas.map((r) => ({
      contrato: r.contrato,
      fornecedor: r.fornecedor || null,
      comprador: normBuyer(r.comprador) || null,
      vencimento: r.df.iso || null,
      dias: r.dias,
      statusCW: r.statusCW || null,
      resultado: r.resultado || null,
      decisao: r.decisao || null,
      modalidade: r.modalidade || null,
      valorContrato: r.valorContrato,
      motivo: r.observacao || null,
      atencao: (r.resultado || "").indexOf("VERIFICAR") >= 0 ? "Jurídico" : null,
    })),
    vencidasPendentes: verificar.map((r) => ({
      contrato: r.contrato,
      fornecedor: r.fornecedor || null,
      comprador: normBuyer(r.comprador) || null,
      vencimento: r.df.iso || null,
      dias: r.dias,
      statusCW: r.statusCW || null,
      resultado: r.resultado || null,
      decisao: r.decisao || null,
      modalidade: r.modalidade || null,
      valorContrato: r.valorContrato,
      motivo: r.observacao || null,
      atencao: (r.resultado || "").indexOf("VERIFICAR") >= 0 ? "Jurídico" : null,
    })),
    vencidasNaoRenovadas: canceladas.map((r) => ({
      contrato: r.contrato,
      fornecedor: r.fornecedor || null,
      comprador: normBuyer(r.comprador) || null,
      vencimento: r.df.iso || null,
      dias: r.dias,
      statusCW: r.statusCW || null,
      resultado: r.resultado || null,
      decisao: r.decisao || null,
      modalidade: r.modalidade || null,
      valorContrato: r.valorContrato,
      motivo: r.observacao || null,
      atencao: (r.resultado || "").indexOf("VERIFICAR") >= 0 ? "Jurídico" : null,
    })),
    prioridades: priorities,
    carteira: [],
    renovacaoEmAndamento: inProgress ? {
      contrato: inProgress.contrato,
      comprador: normBuyer(inProgress.comprador) || null,
      vencimento: inProgress.df.iso || null,
      texto: [inProgress.cw, inProgress.decisao].filter((value) => Boolean(value)).join(" · "),
    } : null,
    notas: [],
  };
}



  let previousProcesses: ProcessRecord[] = [];
  let previousSnapshot: PreviousSnapshot | null = null;
  const previousDocument: PreviousSnapshot | null = snapshotAnteriorJson && snapshotAnteriorJson.trim()
    ? JSON.parse(snapshotAnteriorJson) as PreviousSnapshot
    : null;
  previousSnapshot = previousDocument ? (previousDocument.snapshot || previousDocument) : null;
  for (const chunkJson of (processosAnterioresJson || [])) {
    if (!chunkJson || !chunkJson.trim()) continue;
    const parsedChunk: unknown = JSON.parse(chunkJson);
    if (!Array.isArray(parsedChunk)) throw new Error("Um bloco anterior de Processos não é um array JSON.");
    previousProcesses.push(...Array.from((parsedChunk as ProcessRecord[])));
  }
  if (previousSnapshot && !previousSnapshot.referenceDate) {
    throw new Error("O snapshot anterior não possui referenceDate.");
  }
  if (previousSnapshot && previousSnapshot.referenceDate > referenceDate) {
    throw new Error(`O snapshot anterior (${previousSnapshot.referenceDate}) é mais recente que a nova referência (${referenceDate}).`);
  }
  if (Boolean(previousSnapshot) !== (previousProcesses.length > 0)) {
    throw new Error("Histórico anterior incompleto: informe snapshot e todos os blocos ativos de Processos, ou nenhum deles na primeira carga.");
  }

function negotiationIdentity(n: Negotiation): string {
  return n.ariba ? `ARIBA:${n.ariba}` : `LOTE:${upper(n.descricao)}|${n.comprador}|${n.area}`;
}
const previousFinalIds = new Set<string>(previousProcesses.filter((x) => x.sn === "concluido").map((x) => x.ar ? `ARIBA:${x.ar}` : `LOTE:${upper(x.o)}|${upper(x.r)}|${areaKey(x.a)}`));
const concludedSource = previousProcesses.length ? finalizedNegotiations.filter((n) => !previousFinalIds.has(negotiationIdentity(n))) : finalizedNegotiations;
const atasConcluidas = concludedSource.map((n) => {
  const fornecedores = [...Array.from(new Set<string>(flattenRows(n.contratosVinculados.map((ct: string) => contracts.get(ct)?.fornecedores || []))))];
  return {
    key: n.contratosEncontrados.join("") || negotiationIdentity(n),
    descricao: n.descricao,
    contrato: n.contratoTexto ? n.contratoTexto.replace(/\s*\/\s*/g, " / ") : null,
    fornecedor: fornecedores.length ? fornecedores.join(" / ") : null,
    itens: n.qtdItens,
    comprador: n.comprador || null,
    area: n.area || null,
    etapa: n.etapa,
    valor: n.propostaFinal || null,
  };
});
const fornecedoresPorContrato: { [key: string]: string } = dictionaryFromEntries([...Array.from(contracts.values())].map((c) => [c.contrato, c.fornecedores.join(" / ")]));
const missingSupplierFinals = finalizedNegotiations.filter((n) => n.contratosVinculados.length === 0);

const snapshot = {
  schemaVersion: 2,
  referenceDate,
  sourceFiles: [] as string[],
  capturedAt: referenceDate,
  kpis,
  valueAreas,
  savingTotal,
  topCompradores,
  fornecedores,
  fornecedoresGeral,
  evolucao,
  previsoes,
  previsaoMeses,
  atasConcluidas,
  fornecedoresPorContrato: {} as { [key: string]: string },
  statusAtas,
  coverage: { found: BLOCK_KEYS, missing: [] as string[] },
  notes: [] as string[],
  previousWeek: previousSnapshot && previousSnapshot.kpis
    ? {
      referenceDate: previousSnapshot.referenceDate,
      kpis: previousSnapshot.kpis,
    }
    : null,
};
const document = { schemaVersion: 1, kind: "giro-snapshot", snapshot };

// ---------- Registros de Processos no schema atual ----------
const supplierContractCount = new Map<string, number>();
for (const contract of Array.from(contracts.values())) {
  for (const supplier of contract.fornecedores) supplierContractCount.set(supplier, (supplierContractCount.get(supplier) || 0) + 1);
}

const contractRecords = [...Array.from(contracts.values())].map((contract) => {
  const info = contractEnrich.get(contract.contrato);
  const groupClean = contract.grupoRaw.replace(/\s*\(\d+\)\s*$/, "").trim();
  const materials = [...Array.from(new Set<string>(contract.items.map((x: BaseItem) => x.material).filter((value) => Boolean(value))))];
  const matSample = materials.slice(0, 2).join("; ");
  const objeto = info?.lote
    ? `${info.lote}${groupClean ? ` — ${groupClean}` : ""}`
    : groupClean
      ? `${groupClean} — ${matSample}`
      : matSample || "Contrato SAP";
  const linkedRenewal = renewals.find((renewal) => (renewal.linkedContract || renewal.contrato) === contract.contrato);
  const consumo = [contract.comSaldo ? `${contract.comSaldo} c/ saldo` : "", contract.consumido ? `${contract.consumido} consum.` : ""].filter((value) => Boolean(value)).join(" · ");
  const fp = contract.fornecedores[0] || "";
  const fm = fp ? supplierContractCount.get(fp) || 1 : 0;
  const sl = contract.consumido > 0 && contract.comSaldo === 0 ? "sem_saldo" : contract.consumido > 0 ? "parcial" : "integral";
  const sv = info ? Math.max(info.sh || 0, info.sp || 0) : 0;
  const materialWords = materials.join(" ").split(/[\s,;/()-]+/).filter((w) => w.length >= 4 && !/^\d+$/.test(w)).slice(0, 12);
  const groupCode = contract.grupoRaw.match(/\((\d+)\)\s*$/)?.[1] || "";
  return compact({
    n: contract.contrato,
    ar: info?.ariba || "",
    o: objeto,
    a: areaLabel(contract.area),
    nat: "Contratos Vigentes",
    f: contract.fornecedores.join(" / "),
    fp,
    fm: fm >= 2 ? fm : 0,
    r: contract.comprador,
    g: contract.gestor,
    gr: contract.grupo,
    e: contract.statusVig || "VÁLIDO",
    td: contract.tipoDoc,
    sl,
    qc: contract.consumido,
    di: contract.di.br,
    df: contract.df.iso,
    dfb: contract.df.br,
    q: contract.items.length,
    v: contract.valorTotal,
    vd: contract.valorDisp,
    sv: round2(sv),
    c: consumo,
    m: contract.modalidade,
    ob: linkedRenewal?.observacao || "",
    kw: [...Array.from(contract.cws), ...Array.from(contract.cwStatuses), ...Array.from(contract.fornCodes), groupCode, contract.compradorRaw !== contract.comprador ? contract.compradorRaw : "", ...Array.from(materialWords)].filter((value) => Boolean(value)).join(" "),
  });
});

const negotiationRecords = negotiations.map((n) => {
  const linked = n.contratosVinculados.map((ct: string) => contracts.get(ct)).filter((value) => Boolean(value));
  const fornArr = [...Array.from(new Set<string>(flattenRows(linked.map((c: Contract) => c.fornecedores))))];
  const cws = [...Array.from(new Set<string>(flattenRows(linked.map((c: Contract) => c.cws))))];
  const fp = fornArr[0] || "";
  const fm = fp ? supplierContractCount.get(fp) || 0 : 0;
  const isHist = Boolean(n.sn);
  return compact({
    n: n.contratoTexto ? n.contratoTexto.replace(/\s+/g, " ") : n.ariba ? `Ariba ${n.ariba}` : `Lote ${n.descricao}`,
    ar: n.ariba,
    o: n.descricao,
    a: areaLabel(n.area),
    nat: isHist ? "Histórico (Finaliz./Canc.)" : "Atas em Andamento",
    f: fornArr.join(" / "),
    fp,
    fm: fm >= 2 ? fm : 0,
    r: n.comprador,
    gr: n.grupo,
    e: n.etapa,
    sn: n.sn,
    sc: n.sn === "concluido" && linked.length === 0 ? 1 : 0,
    di: n.di.br,
    df: n.df.iso,
    dfb: n.df.br,
    q: n.qtdItens,
    v: n.propostaFinal > 0 ? n.propostaFinal : n.estimativa,
    sv: n.savingHist > 0 ? n.savingHist : n.savingProp > 0 ? n.savingProp : 0,
    c: n.prazo,
    m: n.modalidade,
    kw: [...Array.from(cws), n.compradorRaw !== n.comprador ? n.compradorRaw : "", n.grupoRaw, n.statusAta].filter((value) => Boolean(value)).join(" "),
  });
});
const andamentoActive = negotiationRecords.filter((r) => !r.sn);
const andamentoHist = negotiationRecords.filter((r) => r.sn);
const sortByDfAsc = (a: ProcessRecord, b: ProcessRecord): number => String(a.df || "9999-99-99").localeCompare(String(b.df || "9999-99-99")) || String(a.n).localeCompare(String(b.n));
const sortByDfDesc = (a: ProcessRecord, b: ProcessRecord): number => String(b.df || "0000-00-00").localeCompare(String(a.df || "0000-00-00")) || String(a.n).localeCompare(String(b.n));
contractRecords.sort((a, b) => sortByDfAsc(a, b));
andamentoActive.sort((a, b) => sortByDfAsc(a, b));
andamentoHist.sort((a, b) => sortByDfDesc(a, b));
const allRecords = [...Array.from(andamentoActive), ...Array.from(contractRecords), ...Array.from(andamentoHist)];

let chunks: ProcessRecord[][] = [];
if (allRecords.length >= 3) {
  const perChunk = Math.ceil(allRecords.length / 3);
  const balanced = [0, 1, 2].map((i) => allRecords.slice(i * perChunk, (i + 1) * perChunk));
  if (balanced.every((ch) => JSON.stringify(ch).length <= MAX_CHUNK_CHARS)) chunks = balanced;
}
if (!chunks.length) {
  let current: ProcessRecord[] = [];
  for (const record of allRecords) {
    if (current.length && JSON.stringify([...Array.from(current), record]).length > MAX_CHUNK_CHARS) {
      chunks.push(current);
      current = [];
    }
    current.push(record);
  }
  if (current.length) chunks.push(current);
}


const totalValueCheck = round2(baseItems.reduce((s, x) => s + x.vt, 0));
const snapshotValueCheck = round2(AREAS.reduce((s, a) => s + valueAreas[a].valor, 0));
if (totalValueCheck !== snapshotValueCheck) throw new Error("Valor contratado não reconciliou com a Base.");
if (allRecords.length !== activeNegotiations.length + contracts.size + negotiations.filter((n) => n.sn).length) throw new Error("Contagem de Processos não reconciliou.");
if (chunks.some((ch) => JSON.stringify(ch).length > 63999)) throw new Error("Um bloco excedeu o limite do SharePoint.");
if (flattenRows(chunks).length !== allRecords.length) throw new Error("A paginação perdeu ou duplicou registros.");



  let snapshotJson = JSON.stringify(document);
  const processosJson = chunks.map((chunk) => JSON.stringify(chunk));
  if (snapshotJson.length > 63999 && document.snapshot.previsoes) {
    const bands = Object.keys(document.snapshot.previsoes);
    for (const band of bands) {
      const byArea = document.snapshot.previsoes[band];
      for (const area of Object.keys(byArea)) {
        byArea[area].buyers = [];
      }
    }
    snapshotJson = JSON.stringify(document);
  }
  if (snapshotJson.length > 63999) {
    document.snapshot.previousWeek = document.snapshot.previousWeek
      ? { referenceDate: document.snapshot.previousWeek.referenceDate, kpis: document.snapshot.previousWeek.kpis }
      : null;
    snapshotJson = JSON.stringify(document);
  }
  if (snapshotJson.length > 63999) throw new Error(`O snapshot excedeu o limite do SharePoint: ${snapshotJson.length} caracteres.`);


  const money = (n: number): string => `R$ ${Number(n || 0).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const integer = (n: number): string => Number(n || 0).toLocaleString("pt-BR");
  const totalSaldo = round2(AREAS.reduce((s, a) => s + valueAreas[a].saldoDisponivel, 0));
  const mixedStatusContracts = [...Array.from(contracts.values())].filter((c) => new Set<string>(c.items.map((x: BaseItem) => x.statusVig)).size > 1);
  const recordsWithCw = allRecords.filter((r) => /\bCW\d+\b/i.test(String(r.kw || ""))).length;
  const avisos: string[] = [];
  const negativeBalanceContracts: Contract[] = Array.from(contracts.values()).filter((c) => c.valorDisp < 0);
  const zeroValueReleasedContracts: Contract[] = Array.from(contracts.values()).filter((c) => c.valorTotal === 0 && c.items.some((x) => x.vl > 0));
  const missingCwContracts: Contract[] = Array.from(contracts.values()).filter((c) => !c.cws.some((cw) => /^CW\d+$/i.test(cw)));
  if (negativeBalanceContracts.length) avisos.push(`Saldo negativo na origem em ${negativeBalanceContracts.length} contrato(s): ${negativeBalanceContracts.map((c) => c.contrato).join(", ")}. Valores preservados; conferir a Base.`);
  if (zeroValueReleasedContracts.length) avisos.push(`Valor total zero com valor liberado positivo em ${zeroValueReleasedContracts.length} contrato(s): ${zeroValueReleasedContracts.map((c) => c.contrato).join(", ")}. Não inferido valor a partir da Negociação.`);
  if (missingCwContracts.length) avisos.push(`CW ausente ou não cadastrado em ${missingCwContracts.length} contrato(s): ${missingCwContracts.map((c) => c.contrato).join(", ")}. Busca por contrato preservada.`);
  if (missingSupplierFinals.length) avisos.push(`${missingSupplierFinals.length} finalizada(s) sem fornecedor vinculado pela Base.`);
  if (renewalUnmatched) avisos.push(`${renewalUnmatched} renovação(ões) sem contrato correspondente na Base.`);
  if (mixedStatusContracts.length) avisos.push(`${mixedStatusContracts.length} contrato(s) com mais de um status de vigência.`);
  if (renewalCwFallback) avisos.push(`${renewalCwFallback} renovação(ões) vinculada(s) pelo CW como fallback.`);

  const relatorio = [
    "# GIRO — validação da atualização automática",
    "",
    `- Referência nova: ${referenceDate.split("-").reverse().join("/")}`,
    `- Referência anterior: ${previousSnapshot?.referenceDate ? previousSnapshot.referenceDate.split("-").reverse().join("/") : "primeira carga / não informada"}`,
    `- Processos: ${allRecords.length} = ${andamentoActive.length} andamento + ${contractRecords.length} contratos + ${andamentoHist.length} histórico`,
    `- Base: ${contracts.size} contratos e ${baseItems.length} linhas de itens`,
    `- Registros com CW pesquisável: ${recordsWithCw}`,
    `- Novas finalizadas: ${atasConcluidas.length}`,
    `- Valor contratado: ${money(snapshotValueCheck)}`,
    `- Saldo vigente disponível: ${money(totalSaldo)}`,
    `- Saving sobre proposta: ${money(savingTotal.savingProp)}`,
    `- Blocos de Processos: ${processosJson.map((json, index) => `${index + 1}=${integer(json.length)} caracteres`).join(", ")}`,
    "",
    "## KPIs",
    `- Concluídas: ${integer(kpis.concluidasAtas)} atas / ${integer(kpis.concluidasItens)} itens`,
    `- Andamento: ${integer(kpis.andamentoAtas)} atas / ${integer(kpis.andamentoItens)} itens`,
    `- Itens com saldo: ${integer(kpis.saldoItens)}; itens sem saldo: ${integer(kpis.consumidoItens)}`,
    `- A vencer: ${integer(kpis.aVencerAtas)} atas / ${integer(kpis.aVencerItens)} itens`,
    `- Vencidas: ${integer(kpis.vencidasAtas)} atas / ${integer(kpis.vencidasItens)} itens`,
    "",
    "## Avisos",
    avisos.length ? avisos.map((aviso) => `- ${aviso}`).join("\n") : "- Nenhum aviso adicional.",
    "",
    "Validações concluídas: valor contratado reconciliado, contagem de Processos reconciliada, paginação íntegra e todos os textos abaixo de 63.999 caracteres.",
  ].join("\n");

  console.log(relatorio);
  return {
    ok: true,
    referencia: referenceDate,
    snapshotJson,
    processosJson,
    relatorio,
    totalProcessos: allRecords.length,
    totalAndamento: andamentoActive.length,
    totalContratos: contractRecords.length,
    totalHistorico: andamentoHist.length,
    totalItensBase: baseItems.length,
    totalBlocos: chunks.length,
    tamanhosBlocos: processosJson.map((json) => json.length),
    valorContratado: snapshotValueCheck,
    saldoVigente: totalSaldo,
    savingProposta: savingTotal.savingProp,
    novasFinalizadas: atasConcluidas.length,
    registrosComCw: recordsWithCw,
    avisos,
  };
}
