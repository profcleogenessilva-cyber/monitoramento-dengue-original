-- Step 1: Drop all existing policies
DROP POLICY IF EXISTS "allow_read" ON users;
DROP POLICY IF EXISTS "allow_insert" ON users;
DROP POLICY IF EXISTS "allow_update" ON users;

-- Step 2: Disable RLS temporarily
ALTER TABLE users DISABLE ROW LEVEL SECURITY;
ALTER TABLE dengue_reports DISABLE ROW LEVEL SECURITY;
ALTER TABLE report_actions DISABLE ROW LEVEL SECURITY;

-- Step 3: Clean all existing data
TRUNCATE report_actions CASCADE;
TRUNCATE dengue_reports CASCADE;
TRUNCATE public.users CASCADE;
DELETE FROM auth.identities;
DELETE FROM auth.users;

-- Step 4: Create admin user
DO $$ 
DECLARE 
    v_auth_id uuid := gen_random_uuid();
    v_user_id uuid := gen_random_uuid();
BEGIN
    -- Create auth user with only required fields
    INSERT INTO auth.users (
        id,
        instance_id,
        email,
        encrypted_password,
        email_confirmed_at,
        raw_app_meta_data,
        raw_user_meta_data,
        aud,
        role,
        created_at,
        updated_at,
        last_sign_in_at,
        confirmation_token,
        recovery_token,
        email_change_token_new,
        is_super_admin,
        phone,
        phone_confirmed_at,
        email_change_token_current,
        email_change,
        invited_at
    ) VALUES (
        v_auth_id,
        '00000000-0000-0000-0000-000000000000',
        'admin@sistema.com',
        crypt('Admin@123456', gen_salt('bf')),
        now(),
        '{"provider":"email","providers":["email"]}'::jsonb,
        '{}'::jsonb,
        'authenticated',
        'authenticated',
        now(),
        now(),
        now(),
        '',
        '',
        '',
        false,
        null,
        null,
        '',
        '',
        null
    );

    -- Create identity record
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

    -- Create public user record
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

-- Step 5: Create minimal policies
CREATE POLICY "public_read"
ON public.users
FOR SELECT TO public
USING (true);

CREATE POLICY "authenticated_write"
ON public.users
FOR ALL TO authenticated
USING (true)
WITH CHECK (true);

-- Step 6: Re-enable RLS
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE dengue_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE report_actions ENABLE ROW LEVEL SECURITY;