# ibge-app

**Aluno:** João Pedro Viana Cavalcanti 
**Backend:** https://github.com/joaocavalcantipedroviana/back-end-Ibge

App mobile em **React Native (Expo + TypeScript)** que usa a **API de Localidades do IBGE** e a **localização do usuário (GPS)**, e salva o vínculo entre os dois em um backend próprio (Node + Express + MongoDB).

## Por que a API de Localidades do IBGE?
Ela é pública, não precisa de chave e devolve JSON simples com estados e municípios, com os códigos oficiais. O GPS diz *onde* o usuário está (latitude/longitude) e o IBGE diz *qual município oficial* é aquele lugar. Juntar as duas coisas dá um app útil e fácil de demonstrar.

Endpoints usados:
- `GET /api/v1/localidades/estados?orderBy=nome`
- `GET /api/v1/localidades/estados/{UF}/municipios?orderBy=nome`

## Telas

| Aba | O que faz |
|---|---|
| **IBGE** | Lista os estados com busca (ignora acentos); ao tocar em um, mostra os municípios dele, também com busca, e o código IBGE |
| **Localização** | Pede permissão, lê o GPS, descobre o município no IBGE e salva no backend (`POST /registros`) |
| **Histórico** | Mostra os registros salvos no banco (`GET /registros`), com "Ver no mapa" e atualização ao puxar a lista |

A navegação é feita com **React Navigation** (Bottom Tabs). Todas as telas tratam carregando, erro (com botão "Tentar de novo") e lista vazia, e as chamadas de rede têm limite de 15 segundos.

## Como funciona a captura de localização
1. `expo-location` pede a permissão (se for negada, o app oferece abrir as configurações).
2. Lê as coordenadas do GPS; se o GPS demorar, usa a última posição conhecida.
3. `reverseGeocodeAsync` converte as coordenadas em cidade e estado.
4. O app procura essa cidade e esse estado na API do IBGE para pegar os códigos oficiais.
5. O botão **Salvar** envia tudo ao backend.

## Estrutura

```
App.tsx                      navegação em abas (React Navigation)
index.ts                     ponto de entrada do Expo
src/
├── api.ts                   chamadas ao IBGE e ao backend (GET e POST)
├── ui.tsx                   cores e componentes reutilizados (Botao, Etiqueta, Aviso)
└── screens/
    ├── IbgeScreen.tsx        estados e municípios do IBGE
    ├── LocalizacaoScreen.tsx GPS + salvar no backend
    └── HistoricoScreen.tsx   lista dos registros salvos
```

## Como rodar

Pré-requisitos: Node 18+, app **Expo Go** atualizado no celular e o [backend](https://github.com/joaocavalcantipedroviana/back-end-Ibge) rodando.

```bash
git clone https://github.com/joaocavalcantipedroviana/front-endIbge
cd Front-end-ibge
npm install
cp .env.example .env     # edite EXPO_PUBLIC_API_URL
npx expo start -c        # escaneie o QR code com o Expo Go
```

### Variável de ambiente

| Variável | Descrição |
|---|---|
| `EXPO_PUBLIC_API_URL` | URL do backend, sem barra no final |

| Cenário | Valor |
|---|---|
| GitHub Codespaces (porta 3000 **Public**) | `https://<codespace>-3000.app.github.dev` |
| Celular na mesma rede Wi-Fi | `http://IP-DA-MAQUINA:3000` |
| Emulador Android | `http://10.0.2.2:3000` |
| Simulador iOS | `http://localhost:3000` |

O Expo só lê o `.env` ao iniciar. Depois de editar, reinicie com `npx expo start -c`.

### Rodando pelo GitHub Codespaces
Use o túnel do Expo para o celular alcançar o Metro:
```bash
npx expo start --tunnel -c
```
Se pedir para instalar o `@expo/ngrok`, aceite. A API do backend é acessada pela URL pública da porta **3000**.

## Problemas comuns

Expo · React Native · TypeScript · React Navigation (Bottom Tabs) · expo-location · Fetch API

## Licença
MIT
