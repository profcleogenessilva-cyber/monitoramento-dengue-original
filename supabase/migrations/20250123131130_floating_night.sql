-- Step 1: Drop all existing policies
DROP POLICY IF EXISTS "enable_all_users_access" ON users;
DROP POLICY IF EXISTS "enable_all_reports_access" ON dengue_reports;
DROP POLICY IF EXISTS "enable_all_actions_access" ON report_actions;

-- Step 2: Temporarily disable RLS
ALTER TABLE users DISABLE ROW LEVEL SECURITY;
ALTER TABLE dengue_reports DISABLE ROW LEVEL SECURITY;
ALTER TABLE report_actions DISABLE ROW LEVEL SECURITY;

-- Step 3: Clean all existing data
TRUNCATE report_actions CASCADE;
TRUNCATE dengue_reports CASCADE;
TRUNCATE public.users CASCADE;
DELETE FROM auth.identities;
DELETE FROM auth.users;

-- Step 4: Create admin user with minimal required fields
DO $$ 
DECLARE 
    v_auth_id uuid := gen_random_uuid();
    v_user_id uuid := gen_random_uuid();
BEGIN
    -- Create auth user with minimal fields
    INSERT INTO auth.users (
        id,
        instance_id,
        email,
        encrypted_password,
        email_confirmed_at,
        raw_app_meta_data,
        aud,
        role,
        created_at,
        updated_at
    ) VALUES (
        v_auth_id,
        '00000000-0000-0000-0000-000000000000',
        'admin@sistema.com',
        crypt('Admin@123456', gen_salt('bf')),
        now(),
        '{"provider":"email","providers":["email"]}'::jsonb,
        'authenticated',
        'authenticated',
        now(),
        now()
    );

    -- Create minimal identity record
    INSERT INTO auth.identities (
        id,
        user_id,
        identity_data,
        provider,
        provider_id,
        created_at,
        updated_at
    ) VALUES (
        v_auth_id,
        v_auth_id,
        jsonb_build_object(
            'sub', v_auth_id::text,
            'email', 'admin@sistema.com'
        ),
        'email',
        v_auth_id::text,
        now(),
        now()
    );

    -- Create minimal public user record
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
        'Administrador',
        'admin@sistema.com',
        now(),
        now()
    );
END $$;

-- Step 5: Create minimal required policies
CREATE POLICY "allow_read"
ON users FOR SELECT
USING (true);

CREATE POLICY "allow_insert"
ON users FOR INSERT
WITH CHECK (true);

CREATE POLICY "allow_update"
ON users FOR UPDATE
USING (true);

-- Step 6: Re-enable RLS with basic policies
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE dengue_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE report_actions ENABLE ROW LEVEL SECURITY;