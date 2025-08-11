# 🧩 Bem vindo ao Junior.

Este projeto é uma aplicação voltada para atender as demandas internas da empresa, facilitando o cadastro de funcionários na plataforma "S"ênior".

---

## 🚀 Tecnologias Utilizadas

- [React](https://reactjs.org/) — interface direta do usuário
- [NodeJS](https://daisyui.com/) — backend
- [PostgreSQL](https://www.postgresql.org/) — banco de dados
- [Vite](https://vitejs.dev/) — build tool leve e rápido
- [Tailwind CSS](https://tailwindcss.com/)
- [DaisyUI](https://daisyui.com/) — componentes prontos e responsivos
- [React Router DOM](https://reactrouter.com/en/main) — rotas SPA
- [Docker + Nginx] 

---

## 📁 Estrutura de Pastas

```bash
# Estrutura de pastas em árvore (tree view)
src/
├── components/                   # Componentes reutilizáveis e genéricos (botões, inputs, tabelas, etc)
│   ├── Button.jsx
│   ├── Input.jsx
│   ├── Card.jsx
│   ├── DataTable.jsx
│   ├── Modal.jsx
│   └── _info.md

├── layout/                       # Layout padrão da aplicação (sidebar, navbar, etc)
│   ├── DashboardLayout.jsx
│   ├── Sidebar.jsx
│   ├── Topbar.jsx
│   └── _info.md

├── modules/                      # Módulos funcionais (cada pasta representa uma área do sistema)
│   ├── home/
│   │   ├── HomePage.jsx
│   │   └── components/
│   │       └── HomeCard.jsx
│   ├── users/
│   │   ├── UsersPage.jsx
│   │   └── components/
│   │       ├── UserTable.jsx
│   │       └── UserForm.jsx
│   ├── reports/
│   │   ├── ReportsPage.jsx
│   │   └── components/
│   │       └── ReportChart.jsx
│   └── _info.md

├── router/                       # Definição das rotas da aplicação
│   ├── AppRoutes.jsx
│   └── _info.md

├── services/                     # Comunicação com APIs
│   ├── api.js
│   ├── usersService.js
│   ├── reportsService.js
│   └── _info.md

├── constants/                    # Constantes globais (rotas, enums, status, etc)
│   ├── routes.js
│   └── _info.md

├── utils/                        # Funções utilitárias
│   ├── formatDate.js
│   ├── validateEmail.js
│   └── _info.md

├── App.jsx                       # Componente raiz
├── main.jsx                      # Ponto de entrada do app (ReactDOM)
└── index.css                     # Estilos globais
```

💡 Todas as pastas principais possuem um arquivo _info.md com explicação do propósito e uso da pasta

## 🎨 Tema & Dark Mode
O projeto já vem com suporte a tema claro e escuro. A troca de tema é automática com base na preferência do usuário ou pode ser feita manualmente através do botão na Topbar.


## 📦 Instalação
⚠️ Requer Node.js v22.14.0 e npm v10.8.2 (ou versões compatíveis)

1. Clone o repositório

2. Instale as dependências:
```npm install```

3. Rode o projeto em modo de desenvolvimento:
```npm run dev```

## 🏗️ Build para produção

```
npm run build
```
Os arquivos gerados ficarão em dist/, prontos para serem servidos por um servidor como o Nginx.

## ✍️ Autores
- Template construido por Noan e Gerake.
- Frontend adaptado e desenvolvido por Lucas Joakinson
- Backend desenvolvido por Lucas e Kauê.
- Banco de dados estruturado por Kauê.
