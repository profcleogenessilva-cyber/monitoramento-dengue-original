-- Step 1: Disable RLS
ALTER TABLE users DISABLE ROW LEVEL SECURITY;
ALTER TABLE dengue_reports DISABLE ROW LEVEL SECURITY;
ALTER TABLE report_actions DISABLE ROW LEVEL SECURITY;

-- Step 2: Clean existing data
DELETE FROM report_actions;
DELETE FROM dengue_reports;
DELETE FROM public.users;
DELETE FROM auth.identities WHERE provider = 'email';
DELETE FROM auth.users WHERE email = 'admin@sistema.com';

-- Step 3: Create basic policies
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

-- Step 4: Create admin user with all required fields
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
    updated_at
) VALUES (
    gen_random_uuid(),
    '00000000-0000-0000-0000-000000000000',
    'admin@sistema.com',
    crypt('123456', gen_salt('bf')),
    now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{}'::jsonb,
    'authenticated',
    'authenticated',
    now(),
    now()
);