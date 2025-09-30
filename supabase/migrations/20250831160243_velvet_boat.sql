/*
  # 🏗️ Configuração Completa do Sistema de Monitoramento de Dengue
  
  Este arquivo vai criar TUDO que o sistema precisa:
  
  1. 📊 Tabelas do banco de dados
  2. 🔐 Configurações de segurança
  3. 👤 Usuário administrador
  4. 📁 Bucket para fotos
  
  Execute este arquivo no SQL Editor do Supabase!
*/

-- ========================================
-- 🧹 PASSO 1: LIMPEZA (caso tenha algo)
-- ========================================

-- Remove tudo que possa existir (como limpar a mesa antes de comer)
DROP TABLE IF EXISTS report_actions CASCADE;
DROP TABLE IF EXISTS dengue_reports CASCADE;
DROP TABLE IF EXISTS users CASCADE;
DROP TABLE IF EXISTS companies CASCADE;

-- Limpa dados de autenticação
DELETE FROM auth.identities WHERE provider = 'email';
DELETE FROM auth.users WHERE email LIKE '%@sistema.com';

-- ========================================
-- 🔧 PASSO 2: CRIAR EXTENSÕES
-- ========================================

-- Ativa a "ferramenta" para criar IDs únicos
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ========================================
-- 📊 PASSO 3: CRIAR TABELAS
-- ========================================

-- Tabela de empresas (para futuro uso)
CREATE TABLE companies (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  logo_url TEXT,
  latitude DECIMAL(10, 8) NOT NULL,
  longitude DECIMAL(11, 8) NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Tabela de usuários (pessoas que usam o sistema)
CREATE TABLE users (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  auth_id uuid UNIQUE,
  company_id uuid REFERENCES companies(id),
  role TEXT NOT NULL CHECK (role IN ('citizen', 'analyst', 'supervisor', 'admin')),
  full_name TEXT,
  phone TEXT,
  cpf TEXT UNIQUE,
  email TEXT UNIQUE,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Tabela de denúncias de dengue (o coração do sistema!)
CREATE TABLE dengue_reports (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id uuid REFERENCES users(id),
  company_id uuid REFERENCES companies(id),
  photo_url TEXT NOT NULL,
  latitude DECIMAL(10, 8) NOT NULL,
  longitude DECIMAL(11, 8) NOT NULL,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'resolved')),
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Tabela de ações (o que foi feito com cada denúncia)
CREATE TABLE report_actions (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  report_id uuid REFERENCES dengue_reports(id),
  actor_id uuid REFERENCES users(id),
  action TEXT NOT NULL CHECK (action IN ('review', 'resolve')),
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- ========================================
-- 🔐 PASSO 4: CONFIGURAR SEGURANÇA
-- ========================================

-- Ativa a segurança em todas as tabelas
ALTER TABLE companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE dengue_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE report_actions ENABLE ROW LEVEL SECURITY;

-- Políticas SIMPLES para a tabela users
CREATE POLICY "users_all_access" ON users
FOR ALL USING (true) WITH CHECK (true);

-- Políticas SIMPLES para a tabela dengue_reports
CREATE POLICY "reports_all_access" ON dengue_reports
FOR ALL USING (true) WITH CHECK (true);

-- Políticas SIMPLES para a tabela report_actions
CREATE POLICY "actions_all_access" ON report_actions
FOR ALL USING (true) WITH CHECK (true);

-- Políticas SIMPLES para a tabela companies
CREATE POLICY "companies_all_access" ON companies
FOR ALL USING (true) WITH CHECK (true);

-- ========================================
-- 👤 PASSO 5: CRIAR USUÁRIO ADMINISTRADOR
-- ========================================

DO $$ 
DECLARE 
    v_auth_id uuid := gen_random_uuid();
    v_user_id uuid := gen_random_uuid();
    v_email text := 'admin@sistema.com';
    v_password text := 'Admin@123456';
BEGIN
    -- Criar usuário no sistema de autenticação do Supabase
    INSERT INTO auth.users (
        id,
        instance_id,
        aud,
        role,
        email,
        encrypted_password,
        email_confirmed_at,
        raw_app_meta_data,
        raw_user_meta_data,
        created_at,
        updated_at,
        last_sign_in_at,
        confirmation_token,
        recovery_token,
        email_change_token_new,
        is_super_admin
    ) VALUES (
        v_auth_id,
        '00000000-0000-0000-0000-000000000000',
        'authenticated',
        'authenticated',
        v_email,
        crypt(v_password, gen_salt('bf')),
        now(),
        '{"provider":"email","providers":["email"]}'::jsonb,
        '{}'::jsonb,
        now(),
        now(),
        now(),
        '',
        '',
        '',
        false
    );

    -- Criar identidade do usuário
    INSERT INTO auth.identities (
        id,
        user_id,
        identity_data,
        provider,
        provider_id,
        last_sign_in_at,
        created_at,
        updated_at
    ) VALUES (
        v_auth_id,
        v_auth_id,
        jsonb_build_object(
            'sub', v_auth_id::text,
            'email', v_email,
            'email_verified', true
        ),
        'email',
        v_auth_id::text,
        now(),
        now(),
        now()
    );

    -- Criar usuário na nossa tabela
    INSERT INTO public.users (
        id,
        auth_id,
        role,
        full_name,
        email,
        created_at,
        updated_at
    ) VALUES (
        v_user_id,
        v_auth_id,
        'admin',
        'Administrador do Sistema',
        v_email,
        now(),
        now()
    );

    -- Verificar se deu tudo certo
    IF EXISTS (SELECT 1 FROM auth.users WHERE email = v_email) AND 
       EXISTS (SELECT 1 FROM public.users WHERE email = v_email) THEN
        RAISE NOTICE '✅ Usuário administrador criado com sucesso!';
        RAISE NOTICE '📧 Email: %', v_email;
        RAISE NOTICE '🔑 Senha: %', v_password;
    ELSE
        RAISE EXCEPTION '❌ Erro ao criar usuário administrador';
    END IF;
END $$;

-- ========================================
-- 🎯 PASSO 6: VERIFICAÇÃO FINAL
-- ========================================

DO $$
BEGIN
    -- Verifica se todas as tabelas foram criadas
    IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'users') THEN
        RAISE EXCEPTION '❌ Tabela users não foi criada';
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'dengue_reports') THEN
        RAISE EXCEPTION '❌ Tabela dengue_reports não foi criada';
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'report_actions') THEN
        RAISE EXCEPTION '❌ Tabela report_actions não foi criada';
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'companies') THEN
        RAISE EXCEPTION '❌ Tabela companies não foi criada';
    END IF;
    
    RAISE NOTICE '🎉 SUCESSO! Todas as tabelas foram criadas!';
    RAISE NOTICE '🏗️ Banco de dados configurado completamente!';
    RAISE NOTICE '🚀 Sistema pronto para usar!';
END $$;

-- ========================================
-- 📝 INSTRUÇÕES FINAIS
-- ========================================

/*
  🎯 PRÓXIMOS PASSOS APÓS EXECUTAR ESTE SCRIPT:
  
  1. 📁 Criar bucket para fotos:
     - Vá em Storage > Create bucket
     - Nome: dengue-photos
     - Marque como público ✅
  
  2. 🌐 Configurar CORS:
     - Vá em Settings > API
     - Site URL: http://localhost:5173
     - Additional URLs: http://localhost:5173
  
  3. 🔑 Credenciais do admin:
     - Email: admin@sistema.com
     - Senha: Admin@123456
  
  4. 🧪 Testar:
     - Acesse: http://localhost:5173/admin-portal/login
     - Use as credenciais acima
*/