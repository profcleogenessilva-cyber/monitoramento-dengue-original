-- Step 1: Clean up existing policies
DROP POLICY IF EXISTS "Users can read their own data" ON users;
DROP POLICY IF EXISTS "Allow citizen creation" ON users;
DROP POLICY IF EXISTS "Admin can manage all users" ON users;
DROP POLICY IF EXISTS "Anyone can view reports" ON dengue_reports;
DROP POLICY IF EXISTS "Anyone can create reports" ON dengue_reports;
DROP POLICY IF EXISTS "Staff can update reports" ON dengue_reports;
DROP POLICY IF EXISTS "Staff can view actions" ON report_actions;
DROP POLICY IF EXISTS "Staff can create actions" ON report_actions;

-- Step 2: Clean existing data
TRUNCATE report_actions CASCADE;
TRUNCATE dengue_reports CASCADE;
TRUNCATE public.users CASCADE;
DELETE FROM auth.identities;
DELETE FROM auth.users;

-- Step 3: Create admin user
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
        last_sign_in_at,
        confirmation_token,
        recovery_token,
        email_change_token_new,
        is_super_admin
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
        false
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

-- Step 4: Create simplified policies
-- Users table policies
CREATE POLICY "enable_all_users_access"
ON users FOR ALL
USING (true)
WITH CHECK (true);

-- Dengue reports table policies
CREATE POLICY "enable_all_reports_access"
ON dengue_reports FOR ALL
USING (true)
WITH CHECK (true);

-- Report actions table policies
CREATE POLICY "enable_all_actions_access"
ON report_actions FOR ALL
USING (true)
WITH CHECK (true);

-- Step 5: Enable RLS but with permissive policies
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE dengue_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE report_actions ENABLE ROW LEVEL SECURITY;