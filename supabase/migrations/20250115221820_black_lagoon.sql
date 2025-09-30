-- Create admin user in auth.users
INSERT INTO auth.users (
  instance_id,
  id,
  aud,
  role,
  email,
  encrypted_password,
  email_confirmed_at,
  created_at,
  updated_at,
  confirmation_token,
  email_change_token_new,
  recovery_token
) VALUES (
  '00000000-0000-0000-0000-000000000000',
  gen_random_uuid(),
  'authenticated',
  'authenticated',
  'admin@example.com',
  crypt('admin123', gen_salt('bf')),
  now(),
  now(),
  now(),
  '',
  '',
  ''
) ON CONFLICT DO NOTHING;

-- Get the auth.users id we just created
WITH auth_user AS (
  SELECT id FROM auth.users WHERE email = 'admin@example.com' LIMIT 1
)
-- Create the corresponding user in our users table
INSERT INTO public.users (
  auth_id,
  role,
  full_name,
  email
) 
SELECT 
  id as auth_id,
  'admin' as role,
  'Admin User' as full_name,
  'admin@example.com' as email
FROM auth_user
ON CONFLICT DO NOTHING;