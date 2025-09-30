# 🦟 Sistema de Monitoramento de Dengue

Sistema completo para denúncias e monitoramento de focos de dengue, desenvolvido com React, TypeScript, Tailwind CSS e Supabase.

## 🌐 Demo Online
- **Site Público**: https://sistema-de-monitoram-fije.bolt.host
- **Portal Admin**: https://sistema-de-monitoram-fije.bolt.host/admin-portal/login

### 🔑 Credenciais de Teste
- **Email**: admin@sistema.com
- **Senha**: Admin@123456

## 🚀 Como Rodar o Projeto Localmente

### 📋 Pré-requisitos
- Node.js (versão 18 ou superior)
- npm ou yarn
- VS Code (recomendado)
- Conta no Supabase

### 🔧 Instalação

1. **Clone ou baixe o projeto**
   ```bash
   # Se você clonou do Git
   git clone <url-do-repositorio>
   cd dengue-monitoring-system
   
   # Ou extraia o arquivo ZIP baixado
   ```

2. **Instale as dependências**
   ```bash
   npm install
   ```

3. **Configure as variáveis de ambiente**
   - Renomeie o arquivo `.env.example` para `.env`
   - Ou crie um arquivo `.env` na raiz do projeto com:
   ```env
   VITE_SUPABASE_URL=sua_url_do_supabase_aqui
   VITE_SUPABASE_ANON_KEY=sua_chave_anon_do_supabase_aqui
   ```

4. **Configure o Supabase**
   - Crie um novo projeto no [Supabase](https://supabase.com)
   - Execute o script `database-setup.sql` no SQL Editor do Supabase
   - Crie um bucket chamado `dengue-photos` no Storage (público)
   - Copie a URL e a chave anon para o arquivo `.env`

5. **Execute o projeto**
   ```bash
   npm run dev
   ```

6. **Acesse o sistema**
   - **Portal Público**: http://localhost:5173
   - **Portal Admin**: http://localhost:5173/admin-portal/login

## 🏗️ Estrutura do Projeto

```
src/
├── components/          # Componentes reutilizáveis
│   ├── ClusteredMap.tsx # Mapa com clusters
│   └── ProtectedRoute.tsx # Proteção de rotas
├── contexts/           # Contextos React
│   └── AuthContext.tsx # Contexto de autenticação
├── layouts/           # Layouts da aplicação
│   └── AdminLayout.tsx # Layout administrativo
├── lib/              # Bibliotecas e configurações
│   ├── supabase.ts   # Cliente Supabase
│   └── database.types.ts # Tipos do banco
├── pages/            # Páginas da aplicação
│   ├── HomePage.tsx          # Página inicial
│   ├── CitizenReport.tsx     # Formulário de denúncia
│   ├── Login.tsx             # Login administrativo
│   ├── AdminPortal.tsx       # Portal administrativo
│   ├── AnalystDashboard.tsx  # Dashboard do analista
│   ├── SupervisorDashboard.tsx # Dashboard do supervisor
│   └── AdminDashboard.tsx    # Dashboard do admin
└── App.tsx           # Componente principal
```

## 🎯 Funcionalidades

### 👥 Portal Público
- ✅ Formulário de denúncia de focos de dengue
- ✅ Upload de fotos com compressão automática
- ✅ Geolocalização automática
- ✅ Mapa interativo para ajuste de localização
- ✅ Validação de CPF
- ✅ reCAPTCHA para segurança

### 🔐 Portal Administrativo
- ✅ Sistema de login seguro
- ✅ Três níveis de acesso (Analista, Supervisor, Admin)
- ✅ Dashboard com estatísticas em tempo real
- ✅ Mapa com clusters de denúncias
- ✅ Gestão de status das denúncias
- ✅ Relatórios exportáveis
- ✅ Gestão de usuários (Admin)

## 🛠️ Tecnologias Utilizadas

- **Frontend**: React 18, TypeScript, Tailwind CSS
- **Roteamento**: React Router DOM
- **Mapas**: React Leaflet, Leaflet
- **Gráficos**: Recharts
- **Formulários**: React Hook Form, Zod
- **Backend**: Supabase (PostgreSQL, Auth, Storage)
- **Build**: Vite
- **Deploy**: Bolt Hosting

## 📊 Banco de Dados

O sistema utiliza 4 tabelas principais:

1. **users** - Usuários do sistema
2. **dengue_reports** - Denúncias de focos
3. **report_actions** - Ações realizadas nas denúncias
4. **companies** - Empresas/organizações

## 🔒 Segurança

- ✅ Row Level Security (RLS) no Supabase
- ✅ Autenticação JWT
- ✅ Validação de dados no frontend e backend
- ✅ Upload seguro de imagens
- ✅ reCAPTCHA para prevenção de spam

## 🚀 Deploy

### Desenvolvimento
```bash
npm run dev
```

### Build para Produção
```bash
npm run build
npm run preview
```

### Deploy Automático
O projeto está configurado para deploy automático no Bolt Hosting.

## 📝 Scripts Disponíveis

- `npm run dev` - Inicia o servidor de desenvolvimento
- `npm run build` - Gera build de produção
- `npm run preview` - Visualiza o build de produção
- `npm run lint` - Executa o linter

## 🆘 Solução de Problemas

### Erro de Conexão com Supabase
1. Verifique se as variáveis no `.env` estão corretas
2. Confirme se o projeto Supabase está ativo
3. Execute o script `database-setup.sql`

### Erro no Upload de Imagens
1. Verifique se o bucket `dengue-photos` existe
2. Confirme se o bucket está marcado como público
3. Verifique as políticas de storage no Supabase

### Erro de Autenticação
1. Confirme se o usuário admin foi criado
2. Verifique as configurações de Auth no Supabase
3. Teste com as credenciais: admin@sistema.com / Admin@123456

## 📞 Suporte

Para dúvidas ou problemas:
1. Verifique este README
2. Consulte a documentação do [Supabase](https://supabase.com/docs)
3. Verifique os logs no console do navegador

## 📄 Licença

Este projeto é de código aberto e está disponível sob a licença MIT.

---

**Desenvolvido com ❤️ para combater a dengue!** 🦟🚫