// URL do backend (vem do arquivo .env) e da API pública do IBGE.
export const API_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3000';
const IBGE = 'https://servicodados.ibge.gov.br/api/v1/localidades';
const AGREGADOS = 'https://servicodados.ibge.gov.br/api/v3/agregados';

// Tipos dos dados usados no app.
export type Estado = { id: number; sigla: string; nome: string; regiao: { nome: string } };

// A lista de municípios do IBGE já vem com as divisões territoriais de cada um.
export type Municipio = {
  id: number;
  nome: string;
  microrregiao?: { nome: string; mesorregiao?: { nome: string } } | null;
  'regiao-imediata'?: { nome: string; 'regiao-intermediaria'?: { nome: string } } | null;
};

// Dados do Censo 2022 de uma localidade (população em pessoas e área em km²).
export type Censo = { populacao?: number; area?: number };

export type Registro = {
  _id: string;
  createdAt: string;
  localizacao: { latitude: number; longitude: number };
  ibge: { estadoId: number; estadoSigla: string; estadoNome: string; municipioId: number; municipioNome: string };
};
export type NovoRegistro = Pick<Registro, 'localizacao' | 'ibge'>;

// Faz a requisição e devolve o JSON. Se algo der errado, lança um erro com
// uma mensagem em português que pode ser mostrada direto para o usuário.
async function pedir<T>(url: string, opcoes?: RequestInit): Promise<T> {
  const controle = new AbortController();
  const timer = setTimeout(() => controle.abort(), 15000); // desiste depois de 15 s

  try {
    const resposta = await fetch(url, { ...opcoes, signal: controle.signal });
    if (!resposta.ok) throw new Error(`O servidor respondeu com erro ${resposta.status}.`);
    if (resposta.status === 204) return undefined as T; // 204 = deu certo, mas não vem corpo (usado no DELETE)
    return await resposta.json();
  } catch (e: any) {
    if (e.name === 'AbortError') throw new Error('A conexão demorou demais. Tente de novo.');
    if (e instanceof TypeError) throw new Error('Sem conexão. Confira a internet e a URL do backend (.env).');
    if (e instanceof SyntaxError) throw new Error('O endereço respondeu, mas não é a API. A porta 3000 está pública?');
    throw e;
  } finally {
    clearTimeout(timer);
  }
}

// --- API do IBGE ---
export const buscarEstados = () => pedir<Estado[]>(`${IBGE}/estados?orderBy=nome`);
export const buscarMunicipios = (uf: string) => pedir<Municipio[]>(`${IBGE}/estados/${uf}/municipios?orderBy=nome`);

// Busca população (variável 93) e área (variável 6318) do Censo 2022, tabela 4714.
// `localidades` diz de quem queremos os dados. Exemplos:
//   'N3[all]' = todos os estados | 'N6[N3[26]]' = municípios do estado 26 | 'N6[2611606]' = um município
// Devolve um objeto { "26": { populacao, area }, ... } indexado pelo código IBGE.
type RespostaCenso = { id: string; resultados?: { series?: { localidade: { id: string }; serie: Record<string, string> }[] }[] }[];

export async function buscarCenso(localidades: string): Promise<Record<string, Censo>> {
  const resposta = await pedir<RespostaCenso>(
    `${AGREGADOS}/4714/periodos/2022/variaveis/93%7C6318?localidades=${localidades}`
  );
  const mapa: Record<string, Censo> = {};
  for (const variavel of resposta) {
    for (const item of variavel.resultados?.[0]?.series ?? []) {
      const valor = Number(Object.values(item.serie)[0]); // "-" ou "..." viram NaN e são ignorados
      if (Number.isNaN(valor)) continue;
      const id = item.localidade.id;
      mapa[id] = mapa[id] ?? {};
      if (variavel.id === '93') mapa[id].populacao = valor;
      if (variavel.id === '6318') mapa[id].area = valor;
    }
  }
  return mapa;
}

// --- Backend ---
// GET /registros: lista o histórico salvo.
export const listarRegistros = () => pedir<Registro[]>(`${API_URL}/registros`);

// POST /registros: salva a localização + dados do IBGE.
export const salvarRegistro = (dados: NovoRegistro) =>
  pedir<Registro>(`${API_URL}/registros`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(dados),
  });

// DELETE /registros/:id: apaga um registro.
export const excluirRegistro = (id: string) => pedir<void>(`${API_URL}/registros/${id}`, { method: 'DELETE' });

// DELETE /registros: apaga todos os registros.
export const excluirTodos = () => pedir<void>(`${API_URL}/registros`, { method: 'DELETE' });

// Tira acentos e deixa minúsculo, para comparar "São Paulo" com "sao paulo".
export const normalizar = (texto: string) =>
  texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();