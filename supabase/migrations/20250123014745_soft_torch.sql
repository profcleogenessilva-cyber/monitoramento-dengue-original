/*
  # Fix user deletion policies and triggers

  1. Changes
    - Drop existing delete policies and triggers
    - Create new policies for both auth.users and public.users
    - Create trigger to handle deletion in correct order
  
  2. Security
    - Allows deletion through both service role and admin users
    - Ensures proper cleanup of related records
    - Handles deletion in correct order
*/

-- Drop all existing delete-related objects
DROP POLICY IF EXISTS "service_role_delete" ON public.users;
DROP TRIGGER IF EXISTS clean_user_references_trigger ON public.users;
DROP FUNCTION IF EXISTS clean_user_references();

-- Create a function to handle user deletion
CREATE OR REPLACE FUNCTION handle_user_deletion()
RETURNS TRIGGER AS $$
BEGIN
    -- First remove references in report_actions
    DELETE FROM report_actions WHERE actor_id = OLD.id;
    
    -- Then remove references in dengue_reports
    DELETE FROM dengue_reports WHERE user_id = OLD.id;
    
    -- Finally, try to delete from auth.users if auth_id exists
    IF OLD.auth_id IS NOT NULL THEN
        -- Use service_role to delete from auth.users
        SET LOCAL ROLE service_role;
        DELETE FROM auth.users WHERE id = OLD.auth_id;
        RESET ROLE;
    END IF;
    
    RETURN OLD;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger for user deletion
CREATE TRIGGER handle_user_deletion_trigger
BEFORE DELETE ON public.users
FOR EACH ROW
EXECUTE FUNCTION handle_user_deletion();

-- Create policy that allows deletion for both service_role and admin users
CREATE POLICY "allow_user_deletion"
ON public.users
FOR DELETE
USING (
    -- Allow service role
    current_setting('role')::text = 'service_role'
    OR
    -- Allow admin users
    EXISTS (
        SELECT 1 FROM public.users
        WHERE auth_id = auth.uid()
        AND role = 'admin'
    )
);