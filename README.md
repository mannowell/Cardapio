# Cardápio

Planeamento de refeições com cálculo automático de calorias e custo:
**web + PWA instalável** e **API REST** (Express + SQLite).

## Os dois modos (sem fingir)

| Modo | Onde corre | Onde ficam as refeições |
|------|-----------|-------------------------|
| **API ligada** | `npm start` local ou na VM | SQLite (`database.db`), via `/api/refeicoes` |
| **Publicado estático** | Vercel (plano gratuito) | Só no dispositivo (`localStorage`) — a API/SQLite não corre em hosting estático |

A página deteta a API (`/api/health`) e **declara o modo no topo**. No modo
estático o cálculo é local, a partir do mesmo `alimentos.json` — uma só fonte
de valores para API e frontend (`public/js/nutricao.js`).

## A base de alimentos — pequena e assumida

`alimentos.json` tem **15 alimentos** (pão, fiambre, queijo, iogurte, cereais,
frutas, café, ovo, carne moída, frango, arroz, feijão, salada, tortilha,
hambúrguer), com calorias e custo **por porção**.

- São **estimativas do projeto original, sem fonte nutricional citada**.
  Servem para planear; não são aconselhamento nutricional nem preços reais.
- **Alimento fora da base não é ignorado em silêncio:** a API responde
  `422` com a lista dos desconhecidos e **não guarda nada**; a UI só oferece
  os alimentos da base.
- Acentos e maiúsculas não importam: `feijao`, `Feijão` e `FEIJÃO` contam igual.
- Repetições contam por porção: `ovo, ovo` = 2 porções.

Para expandir a base, edita `alimentos.json` — de preferência com valores de
uma fonte pública citada aqui.

## Correr localmente (web + API)

Requer Node.js **22.5+** (usa o `node:sqlite` incorporado; sem módulos nativos).

```bash
git clone https://github.com/mannowell/Cardapio.git
cd Cardapio
npm install
npm run icons   # gera os ícones PWA em public/icons/
npm start       # http://localhost:3000  (PORT=8080 npm start para outra porta)
```

No iPhone: abrir o endereço no Safari → **Partilhar → Adicionar ao ecrã
principal**. Abre em ecrã cheio como app.

## API

| Método | Endpoint | Descrição |
|--------|----------|-----------|
| `GET` | `/api/health` | Estado e nº de alimentos |
| `GET` | `/api/alimentos` | Base de alimentos |
| `POST` | `/api/calcular` | Calcula `{ "menu": "arroz, frango" }` sem guardar |
| `GET` | `/api/refeicoes` | Lista refeições |
| `GET` | `/api/refeicoes/:id` | Uma refeição |
| `POST` | `/api/refeicoes` | Cria (201) |
| `PUT` | `/api/refeicoes/:id` | Atualiza |
| `DELETE` | `/api/refeicoes/:id` | Apaga |

As rotas antigas `/refeicoes...` continuam como alias.

```bash
curl -X POST http://localhost:3000/api/refeicoes \
  -H "Content-Type: application/json" \
  -d '{"dia":"Segunda","tipo":"Almoço","menu":"Arroz, Feijao, Frango, Salada","horario":"12:00"}'
# 201 → { "id": 1, ..., "calorias": 470, "custo": 2 }
```

Erros: `400` validação (campos obrigatórios, `horario` HH:MM, id inteiro),
`404` não encontrada, `422` alimento fora da base (com `desconhecidos`).

Segurança: CORS fechado por omissão (mesma origem); para abrir a outra
origem, `CORS_ORIGIN=https://exemplo.pt`. Sem autenticação — pensado para
uso local/pessoal, não expor à internet sem uma camada de acesso à frente.

## Publicar a versão web (Vercel, gratuito)

`vercel.json` já está pronto: o build gera os ícones e copia
`alimentos.json` para `public/`; o output é só `public/` (estático, modo
local). Importar o repo na Vercel ou fazer deploy por ficheiros.
A API completa continua a correr onde houver Node (local/VM).

## Testes

```bash
npm test   # node:test — cálculo, validação e CRUD da API (SQLite em memória)
```

## Estrutura

```
Cardapio/
├── index.js               # arranque (porta)
├── lib/app.js             # API Express + SQLite (node:sqlite)
├── alimentos.json         # base (15 alimentos) — fonte única
├── public/                # web + PWA
│   ├── index.html, style.css, manifest.webmanifest, sw.js
│   └── js/nutricao.js     # cálculo partilhado API/frontend
│       js/app.js          # UI (modo API ou local, declarado)
├── scripts/generate-icons.py
└── tests/                 # nutricao.test.js, api.test.js
```

## Autor

**Wellison Oliveira (mannowell)** — https://github.com/mannowell

## Licença

MIT — ver [LICENSE](LICENSE).
