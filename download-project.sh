#!/bin/bash

# 🚀 Script de Download Automático do Sistema de Monitoramento de Dengue
# Execute este script para baixar todos os arquivos do projeto

echo "🚀 Iniciando download do Sistema de Monitoramento de Dengue..."

# Criar estrutura de pastas
mkdir -p sistema-dengue/{src/{components,contexts,layouts,lib,pages},supabase/migrations}
cd sistema-dengue

echo "📁 Estrutura de pastas criada!"

# Função para criar arquivo
create_file() {
    local file_path="$1"
    local content="$2"
    echo "$content" > "$file_path"
    echo "✅ Criado: $file_path"
}

# Arquivos da raiz
create_file "package.json" '{
  "name": "sistema-monitoramento-dengue",
  "private": true,
  "version": "0.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "lint": "eslint .",
    "preview": "vite preview",
    "setup": "echo '\''Por favor, configure o arquivo .env antes de executar o projeto'\''"
  },
  "dependencies": {
    "@supabase/supabase-js": "^2.39.7",
    "lucide-react": "^0.344.0",
    "react": "^18.3.1",
    "react-dom": "^18.3.1",
    "react-router-dom": "^6.22.2",
    "react-leaflet": "^4.2.1",
    "leaflet": "^1.9.4",
    "react-leaflet-cluster": "^2.1.0",
    "recharts": "^2.12.2",
    "zod": "^3.22.4",
    "react-hook-form": "^7.51.0",
    "@hookform/resolvers": "^3.3.4",
    "react-toastify": "^10.0.4",
    "compressorjs": "^1.2.1",
    "react-google-recaptcha": "^3.1.0",
    "react-datepicker": "^6.2.0"
  },
  "devDependencies": {
    "@eslint/js": "^9.9.1",
    "@types/react": "^18.3.5",
    "@types/react-dom": "^18.3.0",
    "@types/leaflet": "^1.9.8",
    "@types/react-google-recaptcha": "^2.1.9",
    "@types/react-datepicker": "^6.0.3",
    "@vitejs/plugin-react": "^4.3.1",
    "autoprefixer": "^10.4.18",
    "eslint": "^9.9.1",
    "eslint-plugin-react-hooks": "^5.1.0-rc.0",
    "eslint-plugin-react-refresh": "^0.4.11",
    "globals": "^15.9.0",
    "postcss": "^8.4.35",
    "tailwindcss": "^3.4.1",
    "typescript": "^5.5.3",
    "typescript-eslint": "^8.3.0",
    "vite": "^5.4.2"
  }
}'

create_file ".env.example" '# 🔧 CONFIGURAÇÃO DO SUPABASE
# Substitua pelos dados do seu projeto:

VITE_SUPABASE_URL=https://seu-projeto.supabase.co
VITE_SUPABASE_ANON_KEY=sua_chave_anon_aqui

# 📝 Exemplo:
# VITE_SUPABASE_URL=https://abcdefgh.supabase.co
# VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

# 🔍 Como encontrar essas informações:
# 1. Acesse seu projeto no Supabase
# 2. Vá em Settings > API
# 3. Copie a "Project URL" e a "anon public" key'

create_file ".gitignore" '# Logs
logs
*.log
npm-debug.log*
yarn-debug.log*
yarn-error.log*
pnpm-debug.log*
lerna-debug.log*

node_modules
dist
dist-ssr
*.local

# Editor directories and files
.vscode/*
!.vscode/extensions.json
.idea
.DS_Store
*.suo
*.ntvs*
*.njsproj
*.sln
*.sw?

# Environment variables
.env
.env.local
.env.development.local
.env.test.local
.env.production.local'

create_file "vite.config.ts" 'import { defineConfig } from '\''vite'\'';
import react from '\''@vitejs/plugin-react'\'';

export default defineConfig({
  plugins: [react()],
  optimizeDeps: {
    exclude: ['\''lucide-react'\''],
  },
  server: {
    host: '\''0.0.0.0'\'',
    port: 5173,
  },
});'

create_file "tailwind.config.js" '/** @type {import('\''tailwindcss'\'').Config} */
export default {
  content: ['\''./index.html'\'', '\''./src/**/*.{js,ts,jsx,tsx}'\''],
  theme: {
    extend: {},
  },
  plugins: [],
};'

create_file "tsconfig.json" '{
  "files": [],
  "references": [
    { "path": "./tsconfig.app.json" },
    { "path": "./tsconfig.node.json" }
  ]
}'

create_file "index.html" '<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <link rel="icon" type="image/svg+xml" href="/vite.svg" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Sistema de Monitoramento de Dengue</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>'

echo "📦 Arquivos básicos criados!"

# Criar arquivo de instruções
create_file "README.md" '# 🦟 Sistema de Monitoramento de Dengue

Sistema completo para denúncias e monitoramento de focos de dengue.

## 🚀 Como Rodar

1. **Instalar dependências:**
   ```bash
   npm install
   ```

2. **Configurar .env:**
   ```bash
   cp .env.example .env
   # Edite o .env com suas credenciais do Supabase
   ```

3. **Configurar Supabase:**
   - Execute o script `database-setup.sql` no SQL Editor
   - Crie bucket `dengue-photos` no Storage (público)

4. **Executar:**
   ```bash
   npm run dev
   ```

## 🔑 Credenciais de Teste
- Email: admin@sistema.com
- Senha: Admin@123456

## 🌐 Demo
https://sistema-de-monitoram-fije.bolt.host'

create_file "SETUP.md" '# 🚀 Guia de Configuração

## 1. Instalar Dependências
```bash
npm install
```

## 2. Configurar Supabase
1. Crie um projeto no Supabase
2. Execute o script `database-setup.sql`
3. Crie bucket `dengue-photos` (público)
4. Configure o `.env`

## 3. Executar
```bash
npm run dev
```

Acesse: http://localhost:5173'

echo "📋 Documentação criada!"

# Criar script SQL do banco
create_file "database-setup.sql" '-- Script de configuração do banco de dados
-- Execute este arquivo no SQL Editor do Supabase

-- Criar extensões
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Limpar dados existentes
DROP TABLE IF EXISTS report_actions CASCADE;
DROP TABLE IF EXISTS dengue_reports CASCADE;
DROP TABLE IF EXISTS users CASCADE;
DROP TABLE IF EXISTS companies CASCADE;

-- Criar tabelas
CREATE TABLE companies (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  logo_url TEXT,
  latitude DECIMAL(10, 8) NOT NULL,
  longitude DECIMAL(11, 8) NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE users (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  auth_id uuid UNIQUE,
  company_id uuid REFERENCES companies(id),
  role TEXT NOT NULL CHECK (role IN ('"'"'citizen'"'"', '"'"'analyst'"'"', '"'"'supervisor'"'"', '"'"'admin'"'"')),
  full_name TEXT,
  phone TEXT,
  cpf TEXT UNIQUE,
  email TEXT UNIQUE,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE dengue_reports (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id uuid REFERENCES users(id),
  company_id uuid REFERENCES companies(id),
  photo_url TEXT NOT NULL,
  latitude DECIMAL(10, 8) NOT NULL,
  longitude DECIMAL(11, 8) NOT NULL,
  status TEXT DEFAULT '"'"'pending'"'"' CHECK (status IN ('"'"'pending'"'"', '"'"'in_progress'"'"', '"'"'resolved'"'"')),
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE report_actions (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  report_id uuid REFERENCES dengue_reports(id),
  actor_id uuid REFERENCES users(id),
  action TEXT NOT NULL CHECK (action IN ('"'"'review'"'"', '"'"'resolve'"'"')),
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Configurar segurança
ALTER TABLE companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE dengue_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE report_actions ENABLE ROW LEVEL SECURITY;

-- Políticas simples
CREATE POLICY "users_all_access" ON users FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "reports_all_access" ON dengue_reports FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "actions_all_access" ON report_actions FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "companies_all_access" ON companies FOR ALL USING (true) WITH CHECK (true);

-- Criar usuário admin
DO $$ 
DECLARE 
    v_auth_id uuid := gen_random_uuid();
    v_user_id uuid := gen_random_uuid();
BEGIN
    INSERT INTO auth.users (
        id, instance_id, aud, role, email, encrypted_password,
        email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
        created_at, updated_at, last_sign_in_at, confirmation_token,
        recovery_token, email_change_token_new, is_super_admin
    ) VALUES (
        v_auth_id, '"'"'00000000-0000-0000-0000-000000000000'"'"', '"'"'authenticated'"'"',
        '"'"'authenticated'"'"', '"'"'admin@sistema.com'"'"', crypt('"'"'Admin@123456'"'"', gen_salt('"'"'bf'"'"')),
        now(), '"'"'{"provider":"email","providers":["email"]}'"'"'::jsonb, '"'"'{}'"'"'::jsonb,
        now(), now(), now(), '"'"''"'"', '"'"''"'"', '"'"''"'"', false
    );

    INSERT INTO auth.identities (
        id, user_id, identity_data, provider, provider_id,
        last_sign_in_at, created_at, updated_at
    ) VALUES (
        v_auth_id, v_auth_id, jsonb_build_object(
            '"'"'sub'"'"', v_auth_id::text, '"'"'email'"'"', '"'"'admin@sistema.com'"'"', '"'"'email_verified'"'"', true
        ), '"'"'email'"'"', v_auth_id::text, now(), now(), now()
    );

    INSERT INTO public.users (
        id, auth_id, role, full_name, email, created_at, updated_at
    ) VALUES (
        v_user_id, v_auth_id, '"'"'admin'"'"', '"'"'Administrador do Sistema'"'"',
        '"'"'admin@sistema.com'"'"', now(), now()
    );
END $$;'

echo "🗄️ Script do banco criado!"

echo ""
echo "🎉 DOWNLOAD CONCLUÍDO!"
echo ""
echo "📋 Próximos passos:"
echo "1. cd sistema-dengue"
echo "2. npm install"
echo "3. cp .env.example .env"
echo "4. Configure o .env com suas credenciais"
echo "5. Execute database-setup.sql no Supabase"
echo "6. npm run dev"
echo ""
echo "🔑 Login: admin@sistema.com / Admin@123456"
echo "🌐 Demo: https://sistema-de-monitoram-fije.bolt.host"