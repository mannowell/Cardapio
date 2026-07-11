# Cardapio

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=flat-square)](https://opensource.org/licenses/MIT)
[![Node.js](https://img.shields.io/badge/Node.js-18+-339933?style=flat-square&logo=node.js&logoColor=white)](https://nodejs.org/)
[![Express](https://img.shields.io/badge/Express-4.21-000000?style=flat-square&logo=express&logoColor=white)](https://expressjs.com/)
[![SQLite](https://img.shields.io/badge/SQLite-5.1-003B57?style=flat-square&logo=sqlite&logoColor=white)](https://www.sqlite.org/)

API REST for meal planning with automatic nutritional calculation.

## Features

- Full CRUD for meals (create, read, update, delete)
- Automatic calorie and cost calculation based on food database
- Weekly meal planning by day and meal type
- Optional custom schedule per meal
- SQLite storage (no external database server required)

## Tech Stack

- [Node.js](https://nodejs.org/) 18+ - JavaScript runtime
- [Express](https://expressjs.com/) 4.21 - Web framework
- [SQLite3](https://www.sqlite.org/) 5.1 - Embedded database
- [CORS](https://github.com/expressjs/cors) 2.8 - Cross-origin middleware

## Prerequisites

- Node.js 18+
- npm 9+

## Installation

```bash
git clone https://github.com/mannowell/Cardapio.git
cd Cardapio
npm install
```

## Usage

```bash
# Development (with hot reload)
npm run dev

# Production
npm start
```

The API will be available at `http://localhost:3000`. Override the port with the `PORT` environment variable:

```bash
PORT=8080 npm start
```

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/refeicoes` | List all meals |
| `GET` | `/refeicoes/:id` | Get a meal by ID |
| `POST` | `/refeicoes` | Create a new meal |
| `PUT` | `/refeicoes/:id` | Update a meal |
| `DELETE` | `/refeicoes/:id` | Delete a meal |

### Create Meal

```bash
curl -X POST http://localhost:3000/refeicoes \
  -H "Content-Type: application/json" \
  -d '{
    "dia": "Segunda",
    "tipo": "Almoco",
    "menu": "Arroz, Feijao, Frango, Salada",
    "horario": "12:00"
  }'
```

**Response (201):**

```json
{
  "id": 1,
  "dia": "Segunda",
  "tipo": "Almoco",
  "menu": "Arroz, Feijao, Frango, Salada",
  "calorias": 470,
  "custo": 2.0,
  "horario": "12:00"
}
```

### Data Model

| Field | Type | Description |
|-------|------|-------------|
| `id` | INTEGER | Auto-incremented primary key |
| `dia` | TEXT | Day of the week |
| `tipo` | TEXT | Meal type (Cafe, Almoco, Jantar...) |
| `menu` | TEXT | Comma-separated food items |
| `calorias` | REAL | Total calories (auto-calculated) |
| `custo` | REAL | Total cost (auto-calculated) |
| `horario` | TEXT | Optional schedule time |

## How It Works

The server reads nutritional data from `alimentos.json` and automatically calculates calories and total cost for each meal based on the comma-separated items in the `menu` field. Each food item must be defined in the JSON database.

## Project Structure

```
Cardapio/
├── index.js           # API entry point and routes
├── alimentos.json     # Food nutritional database
├── database.db        # SQLite database (auto-created)
├── package.json       # Dependencies and scripts
└── .gitignore
```

## Contributing

1. Fork the project
2. Create a feature branch: `git checkout -b feature/my-feature`
3. Commit changes: `git commit -m 'feat: add new feature'`
4. Push to the branch: `git push origin feature/my-feature`
5. Open a Pull Request

## Author

**Wellison Oliveira (mannowell)**

[![GitHub](https://img.shields.io/badge/GitHub-mannowell-181717?style=flat-square&logo=github)](https://github.com/mannowell)
[![Upwork](https://img.shields.io/badge/Upwork-Wellison%20Oliveira-6FDA44?style=flat-square&logo=upwork)](https://www.upwork.com/freelancers/mannowell)
[![Portfolio](https://img.shields.io/badge/Portfolio-mannowell.github.io-FF6B35?style=flat-square)](https://mannowell.github.io)

## License

MIT
