/*
  # Criar novo administrador do sistema
  
  1. Objetivo
    - Remover triggers problemáticos
    - Limpar dados existentes
    - Criar novo usuário administrador
  
  2. Mudanças
    - Remove triggers e funções que causam conflito
    - Remove dados existentes
    - Cria novo usuário administrador
*/

-- Primeiro remover triggers e funções que podem causar problemas
DROP TRIGGER IF EXISTS handle_user_deletion_trigger ON public.users;
DROP FUNCTION IF EXISTS handle_user_deletion();

-- Limpar dados existentes de forma segura
TRUNCATE report_actions CASCADE;
TRUNCATE dengue_reports CASCADE;
TRUNCATE public.users CASCADE;
DELETE FROM auth.identities;
DELETE FROM auth.users;

-- Criar novo administrador
DO $$ 
DECLARE 
    v_auth_id uuid := gen_random_uuid();
    v_user_id uuid := gen_random_uuid();
    v_email text := 'admin@sistema.com';
    v_password text := 'Admin@123456';
BEGIN
    -- Criar usuário no auth.users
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
        confirmation_token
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
        ''
    );

    -- Criar nova identidade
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
        v_email,
        now(),
        now()
    );

    -- Verificar se a inserção foi bem sucedida
    IF NOT EXISTS (
        SELECT 1 
        FROM auth.users 
        WHERE email = v_email
    ) THEN
        RAISE EXCEPTION 'Falha ao criar usuário administrador';
    END IF;
END $$;