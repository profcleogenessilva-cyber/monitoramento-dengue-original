-- Drop existing policies and triggers
DROP POLICY IF EXISTS "user_delete_policy" ON public.users;
DROP TRIGGER IF EXISTS cascade_delete_user ON public.users;
DROP FUNCTION IF EXISTS delete_auth_user();

-- Create a more permissive delete policy
CREATE POLICY "allow_delete_users"
ON public.users
FOR DELETE
USING (true);

-- Create a safer delete function that handles foreign key constraints
CREATE OR REPLACE FUNCTION safe_delete_user()
RETURNS TRIGGER AS $$
BEGIN
  -- First remove any references in report_actions
  DELETE FROM report_actions WHERE actor_id = OLD.id;
  
  -- Then remove any references in dengue_reports
  DELETE FROM dengue_reports WHERE user_id = OLD.id;
  
  -- Finally, try to delete from auth.users if auth_id exists
  IF OLD.auth_id IS NOT NULL THEN
    BEGIN
      DELETE FROM auth.users WHERE id = OLD.auth_id;
    EXCEPTION WHEN OTHERS THEN
      -- Log error but continue with deletion of public.users record
      RAISE NOTICE 'Could not delete auth user: %', SQLERRM;
    END;
  END IF;
  
  RETURN OLD;
END;
$$ LANGUAGE plpgsql;

-- Create the trigger
CREATE TRIGGER safe_delete_user_trigger
BEFORE DELETE ON public.users
FOR EACH ROW
EXECUTE FUNCTION safe_delete_user();