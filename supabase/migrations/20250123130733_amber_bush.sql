-- Step 1: Disable RLS temporarily
ALTER TABLE users DISABLE ROW LEVEL SECURITY;
ALTER TABLE dengue_reports DISABLE ROW LEVEL SECURITY;
ALTER TABLE report_actions DISABLE ROW LEVEL SECURITY;

-- Step 2: Clean existing data
DELETE FROM report_actions;
DELETE FROM dengue_reports;
DELETE FROM public.users;
DELETE FROM auth.identities;
DELETE FROM auth.users;

-- Step 3: Drop existing policies if they exist
DROP POLICY IF EXISTS "basic_access" ON users;
DROP POLICY IF EXISTS "basic_reports" ON dengue_reports;
DROP POLICY IF EXISTS "basic_actions" ON report_actions;

-- Step 4: Create admin user with proper linking
DO $$ 
DECLARE 
    v_auth_id uuid := gen_random_uuid();
    v_user_id uuid := gen_random_uuid();
BEGIN
    -- Create auth user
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
        confirmation_token,
        recovery_token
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
        '',
        ''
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

-- Step 5: Create new basic policies
CREATE POLICY "basic_access"
ON users FOR ALL
USING (true)
WITH CHECK (true);

CREATE POLICY "basic_reports"
ON dengue_reports FOR ALL
USING (true)
WITH CHECK (true);

CREATE POLICY "basic_actions"
ON report_actions FOR ALL
USING (true)
WITH CHECK (true);