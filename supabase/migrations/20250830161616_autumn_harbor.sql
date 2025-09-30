/*
  # Restauração completa do banco de dados do sistema de dengue
  
  1. Limpeza completa
    - Remove todas as tabelas e dados existentes
    - Remove todas as políticas de segurança
    
  2. Criação das tabelas
    - companies: empresas/organizações
    - users: usuários do sistema
    - dengue_reports: denúncias de focos de dengue
    - report_actions: ações realizadas nas denúncias
    
  3. Configuração de segurança
    - Ativa RLS (Row Level Security)
    - Cria políticas simples e funcionais
    
  4. Criação do usuário administrador
    - Email: admin@sistema.com
    - Senha: Admin@123456
*/

-- ========================================
-- PASSO 1: LIMPEZA COMPLETA
-- ========================================

-- Remover todas as políticas existentes
DO $$ 
DECLARE
    r RECORD;
BEGIN
    -- Remove políticas da tabela users
    FOR r IN (SELECT policyname FROM pg_policies WHERE tablename = 'users') LOOP
        EXECUTE 'DROP POLICY IF EXISTS ' || quote_ident(r.policyname) || ' ON users';
    END LOOP;
    
    -- Remove políticas da tabela dengue_reports
    FOR r IN (SELECT policyname FROM pg_policies WHERE tablename = 'dengue_reports') LOOP
        EXECUTE 'DROP POLICY IF EXISTS ' || quote_ident(r.policyname) || ' ON dengue_reports';
    END LOOP;
    
    -- Remove políticas da tabela report_actions
    FOR r IN (SELECT policyname FROM pg_policies WHERE tablename = 'report_actions') LOOP
        EXECUTE 'DROP POLICY IF EXISTS ' || quote_ident(r.policyname) || ' ON report_actions';
    END LOOP;
    
    -- Remove políticas da tabela companies
    FOR r IN (SELECT policyname FROM pg_policies WHERE tablename = 'companies') LOOP
        EXECUTE 'DROP POLICY IF EXISTS ' || quote_ident(r.policyname) || ' ON companies';
    END LOOP;
END $$;

-- Remover todas as tabelas se existirem
DROP TABLE IF EXISTS report_actions CASCADE;
DROP TABLE IF EXISTS dengue_reports CASCADE;
DROP TABLE IF EXISTS users CASCADE;
DROP TABLE IF EXISTS companies CASCADE;

-- Limpar dados de autenticação
DELETE FROM auth.identities;
DELETE FROM auth.users;

-- ========================================
-- PASSO 2: CRIAR EXTENSÕES NECESSÁRIAS
-- ========================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ========================================
-- PASSO 3: CRIAR TABELAS
-- ========================================

-- Tabela de empresas/organizações
CREATE TABLE companies (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  logo_url TEXT,
  latitude DECIMAL(10, 8) NOT NULL,
  longitude DECIMAL(11, 8) NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Tabela de usuários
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

-- Tabela de denúncias de dengue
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

-- Tabela de ações realizadas nas denúncias
CREATE TABLE report_actions (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  report_id uuid REFERENCES dengue_reports(id),
  actor_id uuid REFERENCES users(id),
  action TEXT NOT NULL CHECK (action IN ('review', 'resolve')),
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- ========================================
-- PASSO 4: CONFIGURAR SEGURANÇA (RLS)
-- ========================================

-- Ativar RLS em todas as tabelas
ALTER TABLE companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE dengue_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE report_actions ENABLE ROW LEVEL SECURITY;

-- ========================================
-- PASSO 5: CRIAR POLÍTICAS SIMPLES
-- ========================================

-- Políticas para a tabela users
CREATE POLICY "users_select_policy" ON users
FOR SELECT USING (true);

CREATE POLICY "users_insert_policy" ON users
FOR INSERT WITH CHECK (true);

CREATE POLICY "users_update_policy" ON users
FOR UPDATE USING (true);

CREATE POLICY "users_delete_policy" ON users
FOR DELETE USING (true);

-- Políticas para a tabela dengue_reports
CREATE POLICY "reports_select_policy" ON dengue_reports
FOR SELECT USING (true);

CREATE POLICY "reports_insert_policy" ON dengue_reports
FOR INSERT WITH CHECK (true);

CREATE POLICY "reports_update_policy" ON dengue_reports
FOR UPDATE USING (true);

-- Políticas para a tabela report_actions
CREATE POLICY "actions_select_policy" ON report_actions
FOR SELECT USING (true);

CREATE POLICY "actions_insert_policy" ON report_actions
FOR INSERT WITH CHECK (true);

-- Políticas para a tabela companies
CREATE POLICY "companies_select_policy" ON companies
FOR SELECT USING (true);

CREATE POLICY "companies_insert_policy" ON companies
FOR INSERT WITH CHECK (true);

CREATE POLICY "companies_update_policy" ON companies
FOR UPDATE USING (true);

-- ========================================
-- PASSO 6: CRIAR USUÁRIO ADMINISTRADOR
-- ========================================

DO $$ 
DECLARE 
    v_auth_id uuid := gen_random_uuid();
    v_user_id uuid := gen_random_uuid();
    v_email text := 'admin@sistema.com';
    v_password text := 'Admin@123456';
BEGIN
    -- Criar usuário no sistema de autenticação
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

    -- Criar usuário na tabela pública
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

    -- Verificar se tudo foi criado corretamente
    IF NOT EXISTS (SELECT 1 FROM auth.users WHERE email = v_email) THEN
        RAISE EXCEPTION 'Erro: Não foi possível criar o usuário administrador';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM public.users WHERE email = v_email) THEN
        RAISE EXCEPTION 'Erro: Não foi possível criar o registro público do usuário';
    END IF;

    RAISE NOTICE 'Usuário administrador criado com sucesso!';
    RAISE NOTICE 'Email: %', v_email;
    RAISE NOTICE 'Senha: %', v_password;
END $$;

-- ========================================
-- PASSO 7: VERIFICAÇÃO FINAL
-- ========================================

-- Verificar se todas as tabelas foram criadas
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'users') THEN
        RAISE EXCEPTION 'Erro: Tabela users não foi criada';
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'dengue_reports') THEN
        RAISE EXCEPTION 'Erro: Tabela dengue_reports não foi criada';
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'report_actions') THEN
        RAISE EXCEPTION 'Erro: Tabela report_actions não foi criada';
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'companies') THEN
        RAISE EXCEPTION 'Erro: Tabela companies não foi criada';
    END IF;
    
    RAISE NOTICE 'Todas as tabelas foram criadas com sucesso!';
    RAISE NOTICE 'Banco de dados restaurado completamente!';
END $$;