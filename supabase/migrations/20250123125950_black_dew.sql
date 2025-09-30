-- Remover todas as políticas existentes
DROP POLICY IF EXISTS "citizen_insert_policy" ON users;
DROP POLICY IF EXISTS "user_read_policy" ON users;
DROP POLICY IF EXISTS "admin_update_policy" ON users;
DROP POLICY IF EXISTS "view_reports_policy" ON dengue_reports;
DROP POLICY IF EXISTS "create_reports_policy" ON dengue_reports;
DROP POLICY IF EXISTS "update_reports_policy" ON dengue_reports;

-- Política simples para leitura de usuários
CREATE POLICY "enable_read_access"
ON users FOR SELECT
USING (true);

-- Política simples para inserção de usuários
CREATE POLICY "enable_insert_access"
ON users FOR INSERT
WITH CHECK (true);

-- Política simples para atualização de usuários
CREATE POLICY "enable_update_access"
ON users FOR UPDATE
USING (true);

-- Política simples para leitura de denúncias
CREATE POLICY "enable_read_reports"
ON dengue_reports FOR SELECT
USING (true);

-- Política simples para inserção de denúncias
CREATE POLICY "enable_insert_reports"
ON dengue_reports FOR INSERT
WITH CHECK (true);

-- Política simples para atualização de denúncias
CREATE POLICY "enable_update_reports"
ON dengue_reports FOR UPDATE
USING (true);

-- Política simples para leitura de ações
CREATE POLICY "enable_read_actions"
ON report_actions FOR SELECT
USING (true);

-- Política simples para inserção de ações
CREATE POLICY "enable_insert_actions"
ON report_actions FOR INSERT
WITH CHECK (true);

-- Recriar usuário admin com senha mais simples
DO $$ 
DECLARE 
    v_auth_id uuid := gen_random_uuid();
    v_user_id uuid := gen_random_uuid();
BEGIN
    -- Limpar dados existentes
    TRUNCATE report_actions CASCADE;
    TRUNCATE dengue_reports CASCADE;
    TRUNCATE public.users CASCADE;
    DELETE FROM auth.identities;
    DELETE FROM auth.users;

    -- Criar usuário auth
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
        confirmation_token
    ) VALUES (
        v_auth_id,
        '00000000-0000-0000-0000-000000000000',
        'authenticated',
        'authenticated',
        'admin@sistema.com',
        crypt('123456', gen_salt('bf')), -- Senha simplificada para testes
        now(),
        '{"provider":"email","providers":["email"]}'::jsonb,
        '{}'::jsonb,
        now(),
        now(),
        ''
    );

    -- Criar identidade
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
            'email', 'admin@sistema.com',
            'email_verified', true
        ),
        'email',
        v_auth_id::text,
        now(),
        now(),
        now()
    );

    -- Criar usuário público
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
        'admin@sistema.com',
        now(),
        now()
    );
END $$;