-- Drop existing delete policy
DROP POLICY IF EXISTS "admin_delete_policy" ON public.users;

-- Create new delete policy that allows service role and admin users
CREATE POLICY "user_delete_policy"
ON public.users
FOR DELETE
USING (
  (auth.uid() IN (
    SELECT auth_id 
    FROM users 
    WHERE role = 'admin'
  ))
  OR
  -- Allow service role (used by Supabase Studio)
  (current_setting('role') = 'service_role')
);

-- Recreate the cascade delete trigger with additional checks
CREATE OR REPLACE FUNCTION delete_auth_user()
RETURNS TRIGGER AS $$
BEGIN
  -- Only delete from auth.users if the user has auth_id
  IF OLD.auth_id IS NOT NULL THEN
    DELETE FROM auth.users WHERE id = OLD.auth_id;
  END IF;
  RETURN OLD;
END;
$$ LANGUAGE plpgsql;

-- Drop existing trigger if exists
DROP TRIGGER IF EXISTS cascade_delete_user ON public.users;

-- Recreate the trigger
CREATE TRIGGER cascade_delete_user
BEFORE DELETE ON public.users
FOR EACH ROW
EXECUTE FUNCTION delete_auth_user();