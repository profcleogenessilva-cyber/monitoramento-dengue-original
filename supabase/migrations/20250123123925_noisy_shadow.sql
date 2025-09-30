/*
  # Atualizar credenciais do administrador
  
  1. Objetivo
    - Atualizar email, senha e nome do administrador
  
  2. Mudanças
    - Atualiza email em auth.users e auth.identities
    - Atualiza senha em auth.users
    - Atualiza nome e email em public.users
*/

DO $$ 
DECLARE 
    v_auth_id uuid;
    v_user_id uuid;
BEGIN
    -- Obter IDs do usuário atual
    SELECT auth_id, id INTO v_auth_id, v_user_id
    FROM public.users
    WHERE email = 'cleomatematica@hotmail.com';

    -- Atualizar auth.users
    UPDATE auth.users
    SET 
        email = 'admin@sistema.com',
        encrypted_password = crypt('Admin@123456', gen_salt('bf')),
        updated_at = now()
    WHERE id = v_auth_id;

    -- Atualizar auth.identities
    UPDATE auth.identities
    SET 
        identity_data = jsonb_build_object(
            'sub', user_id::text,
            'email', 'admin@sistema.com'
        ),
        updated_at = now()
    WHERE user_id = v_auth_id;

    -- Atualizar public.users
    UPDATE public.users
    SET 
        full_name = 'Administrador do Sistema',
        email = 'admin@sistema.com',
        updated_at = now()
    WHERE id = v_user_id;
END $$;