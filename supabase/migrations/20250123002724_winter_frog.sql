-- Drop existing admin if exists and create new one with proper setup
DO $$ 
DECLARE 
    v_auth_id uuid;
    v_user_id uuid;
    v_provider_id text;
BEGIN
    -- Generate new UUIDs and provider ID
    v_auth_id := gen_random_uuid();
    v_user_id := gen_random_uuid();
    v_provider_id := encode(gen_random_bytes(32), 'hex');

    -- Clean up any existing admin users first
    DELETE FROM auth.users WHERE email = 'admin@dengue.com';
    DELETE FROM public.users WHERE email = 'admin@dengue.com';

    -- Create auth user with proper settings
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
        'admin@dengue.com',
        crypt('Admin@123', gen_salt('bf')),
        now(),
        '{"provider":"email","providers":["email"]}'::jsonb,
        '{}'::jsonb,
        now(),
        now(),
        now(),
        ''
    );

    -- Create identities record with provider_id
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
            'email', 'admin@dengue.com',
            'provider_id', v_provider_id
        ),
        'email',
        v_provider_id,
        now(),
        now(),
        now()
    );

    -- Create public user with admin role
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
        'admin@dengue.com',
        now(),
        now()
    );

END $$;