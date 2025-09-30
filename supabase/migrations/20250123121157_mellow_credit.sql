-- Criar usuário administrador
DO $$ 
DECLARE 
    v_auth_id uuid;
    v_user_id uuid;
BEGIN
    -- Gerar UUIDs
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
        'cleomatematica@hotmail.com', -- ALTERE ESTE EMAIL
        crypt('teoremadetales1#', gen_salt('bf')), -- ALTERE ESTA SENHA
        now(),
        '{"provider":"email","providers":["email"]}'::jsonb,
        '{}'::jsonb,
        now(),
        now(),
        ''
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
            'email', 'cleomatematica@hotmail.com' -- ALTERE ESTE EMAIL
        ),
        'email',
        v_auth_id::text,
        now(),
        now(),
        now()
    );

    -- Criar usuário na tabela public.users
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
        'cleo_dev1', -- ALTERE ESTE NOME
        'cleomatematica@hotmail.com', -- ALTERE ESTE EMAIL
        now(),
        now()
    );
END $$;