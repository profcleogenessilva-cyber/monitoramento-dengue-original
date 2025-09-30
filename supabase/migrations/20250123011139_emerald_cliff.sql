/*
  # Simplify user deletion policies and triggers

  1. Changes
    - Drop existing delete-related objects
    - Create simple delete policy for service role
    - Create function to clean up user references
    - Create trigger for reference cleanup
  
  2. Security
    - Only allows deletion through service role
    - Ensures proper cleanup of related records
*/

-- Drop all existing delete-related objects
DROP POLICY IF EXISTS "allow_delete_users" ON public.users;
DROP TRIGGER IF EXISTS safe_delete_user_trigger ON public.users;
DROP FUNCTION IF EXISTS safe_delete_user();

-- Create a simple delete policy that allows deletion through the service role
CREATE POLICY "service_role_delete"
ON public.users
FOR DELETE
USING (current_setting('role') = 'service_role');

-- Create a simple function to clean up related records
CREATE OR REPLACE FUNCTION clean_user_references()
RETURNS TRIGGER AS $$
BEGIN
    -- Remove references in report_actions
    DELETE FROM report_actions WHERE actor_id = OLD.id;
    
    -- Remove references in dengue_reports
    DELETE FROM dengue_reports WHERE user_id = OLD.id;
    
    RETURN OLD;
END;
$$ LANGUAGE plpgsql;

-- Create a simple trigger that just cleans up references
CREATE TRIGGER clean_user_references_trigger
BEFORE DELETE ON public.users
FOR EACH ROW
EXECUTE FUNCTION clean_user_references();