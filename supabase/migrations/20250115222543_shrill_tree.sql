/*
  # Fix authentication setup
  
  1. Ensure proper admin user creation
  2. Set up correct auth schema configuration
*/

-- Create admin user with proper auth setup
DO $$ 
DECLARE 
    v_auth_id uuid;
    v_user_id uuid;
BEGIN
    -- Generate new UUIDs
    v_auth_id := gen_random_uuid();
    v_user_id := gen_random_uuid();

    -- First try to get existing admin user ID
    SELECT id INTO v_auth_id
    FROM auth.users
    WHERE email = 'admin@example.com'
    LIMIT 1;

    -- If no existing admin user, create new one
    IF v_auth_id IS NULL THEN
        -- Insert into auth.users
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
            'admin@example.com',
            crypt('admin123', gen_salt('bf')),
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
    END IF;

    -- Ensure we have the correct auth_id
    IF v_auth_id IS NULL THEN
        SELECT id INTO v_auth_id
        FROM auth.users
        WHERE email = 'admin@example.com'
        LIMIT 1;
    END IF;

    -- Create or update the public.users record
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
        'Admin User',
        'admin@example.com',
        now(),
        now()
    )
    ON CONFLICT (email) 
    DO UPDATE SET
        auth_id = EXCLUDED.auth_id,
        role = 'admin',
        updated_at = now()
    WHERE public.users.role != 'admin';

END $$;