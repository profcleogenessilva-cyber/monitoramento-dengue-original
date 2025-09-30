-- Step 1: Clean up existing setup
DROP POLICY IF EXISTS "basic_access" ON users;
DROP POLICY IF EXISTS "basic_reports" ON dengue_reports;
DROP POLICY IF EXISTS "basic_actions" ON report_actions;

-- Step 2: Enable RLS on all tables
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE dengue_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE report_actions ENABLE ROW LEVEL SECURITY;

-- Step 3: Clean existing data
TRUNCATE report_actions CASCADE;
TRUNCATE dengue_reports CASCADE;
TRUNCATE public.users CASCADE;
DELETE FROM auth.identities;
DELETE FROM auth.users;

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

-- Step 5: Create proper RLS policies
-- Users policies
CREATE POLICY "Users can read their own data"
ON users FOR SELECT
USING (auth_id = auth.uid() OR role = 'citizen');

CREATE POLICY "Allow citizen creation"
ON users FOR INSERT
WITH CHECK (role = 'citizen');

CREATE POLICY "Admin can manage all users"
ON users FOR ALL
USING (
    EXISTS (
        SELECT 1 FROM users
        WHERE users.auth_id = auth.uid()
        AND users.role = 'admin'
    )
);

-- Dengue reports policies
CREATE POLICY "Anyone can view reports"
ON dengue_reports FOR SELECT
USING (true);

CREATE POLICY "Anyone can create reports"
ON dengue_reports FOR INSERT
WITH CHECK (true);

CREATE POLICY "Staff can update reports"
ON dengue_reports FOR UPDATE
USING (
    EXISTS (
        SELECT 1 FROM users
        WHERE users.auth_id = auth.uid()
        AND users.role IN ('analyst', 'supervisor', 'admin')
    )
);

-- Report actions policies
CREATE POLICY "Staff can view actions"
ON report_actions FOR SELECT
USING (
    EXISTS (
        SELECT 1 FROM users
        WHERE users.auth_id = auth.uid()
        AND users.role IN ('analyst', 'supervisor', 'admin')
    )
);

CREATE POLICY "Staff can create actions"
ON report_actions FOR INSERT
WITH CHECK (
    EXISTS (
        SELECT 1 FROM users
        WHERE users.auth_id = auth.uid()
        AND users.role IN ('analyst', 'supervisor', 'admin')
    )
);