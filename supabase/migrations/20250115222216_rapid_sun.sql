/*
  # Create admin user with proper ID handling

  1. Create admin user in auth.users with explicit ID
  2. Create corresponding user in public.users table
  3. Ensure proper ID generation and constraints
*/

-- Create admin user with explicit ID generation
DO $$ 
DECLARE 
    admin_auth_id uuid := gen_random_uuid();
BEGIN
    -- First try to get existing admin user ID
    SELECT id INTO admin_auth_id
    FROM auth.users
    WHERE email = 'admin@example.com'
    LIMIT 1;

    -- If no existing admin user, create new one
    IF admin_auth_id IS NULL THEN
        admin_auth_id := gen_random_uuid();
        
        INSERT INTO auth.users (
            id,
            instance_id,
            aud,
            role,
            email,
            encrypted_password,
            email_confirmed_at,
            created_at,
            updated_at,
            confirmation_token,
            email_change_token_new,
            recovery_token,
            raw_app_meta_data,
            raw_user_meta_data,
            is_super_admin
        ) VALUES (
            admin_auth_id,  -- Use the generated ID
            '00000000-0000-0000-0000-000000000000',
            'authenticated',
            'authenticated',
            'admin@example.com',
            crypt('admin123', gen_salt('bf')),
            now(),
            now(),
            now(),
            '',
            '',
            '',
            '{"provider": "email", "providers": ["email"]}'::jsonb,
            '{}'::jsonb,
            true
        );
    END IF;

    -- Create or update the public.users record
    INSERT INTO public.users (
        id,
        auth_id,
        role,
        full_name,
        email
    ) VALUES (
        gen_random_uuid(),
        admin_auth_id,
        'admin',
        'Admin User',
        'admin@example.com'
    )
    ON CONFLICT (email) 
    DO UPDATE SET
        auth_id = EXCLUDED.auth_id,
        updated_at = now();

END $$;