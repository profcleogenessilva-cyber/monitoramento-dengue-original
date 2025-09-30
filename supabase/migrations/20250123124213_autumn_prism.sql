/*
  # Corrigir credenciais do administrador
  
  1. Objetivo
    - Garantir que as credenciais do administrador estejam corretas
  
  2. Mudanças
    - Atualiza email e senha em auth.users
    - Atualiza email em auth.identities
    - Atualiza dados em public.users
*/

DO $$ 
DECLARE 
    v_auth_id uuid;
    v_user_id uuid;
    v_email text := 'admin@sistema.com';
    v_password text := 'Admin@123456';
BEGIN
    -- Primeiro, vamos verificar se o usuário existe
    SELECT auth_id, id INTO v_auth_id, v_user_id
    FROM public.users
    WHERE role = 'admin';

    IF v_auth_id IS NULL THEN
        -- Se não existir, criar novo usuário admin
        v_auth_id := gen_random_uuid();
        v_user_id := gen_random_uuid();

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
                'email', v_email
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
    ELSE
        -- Se existir, atualizar credenciais
        UPDATE auth.users
        SET 
            email = v_email,
            encrypted_password = crypt(v_password, gen_salt('bf')),
            updated_at = now(),
            email_confirmed_at = now()
        WHERE id = v_auth_id;

        -- Atualizar identidade
        UPDATE auth.identities
        SET 
            identity_data = jsonb_build_object(
                'sub', user_id::text,
                'email', v_email
            ),
            updated_at = now()
        WHERE user_id = v_auth_id;

        -- Atualizar usuário público
        UPDATE public.users
        SET 
            full_name = 'Administrador do Sistema',
            email = v_email,
            updated_at = now()
        WHERE id = v_user_id;
    END IF;
END $$;