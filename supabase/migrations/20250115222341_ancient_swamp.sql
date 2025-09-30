/*
  # Fix auth user creation
  
  1. Create admin user without setting generated columns
  2. Link to public users table
*/

-- Create admin user with explicit ID generation
DO $$ 
DECLARE 
    v_auth_id uuid := gen_random_uuid();
    v_user_id uuid := gen_random_uuid();
BEGIN
    -- First try to get existing admin user ID
    SELECT id INTO v_auth_id
    FROM auth.users
    WHERE email = 'admin@example.com'
    LIMIT 1;

    -- If no existing admin user, create new one
    IF v_auth_id IS NULL THEN
        INSERT INTO auth.users (
            id,
            instance_id,
            aud,
            role,
            email,
            encrypted_password,
            email_confirmed_at,
            last_sign_in_at,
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
            now(),
            '{"provider": "email", "providers": ["email"]}'::jsonb,
            '{}'::jsonb,
            true,
            now(),
            now()
        );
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
        updated_at = now();

END $$;