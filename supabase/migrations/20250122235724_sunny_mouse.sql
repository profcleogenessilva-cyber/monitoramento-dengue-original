-- Create new admin user with explicit ID generation
DO $$ 
DECLARE 
    v_auth_id uuid;
    v_user_id uuid;
BEGIN
    -- Generate new UUIDs
    v_auth_id := gen_random_uuid();
    v_user_id := gen_random_uuid();

    -- Create auth user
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
        is_super_admin,
        created_at,
        updated_at
    ) VALUES (
        v_auth_id,
        '00000000-0000-0000-0000-000000000000',
        'authenticated',
        'authenticated',
        'admin2@example.com',
        crypt('admin456', gen_salt('bf')),
        now(),
        jsonb_build_object(
            'provider', 'email',
            'providers', array['email']
        ),
        jsonb_build_object(),
        true,
        now(),
        now()
    );

    -- Create public user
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
        'Admin User 2',
        'admin2@example.com',
        now(),
        now()
    );

END $$;