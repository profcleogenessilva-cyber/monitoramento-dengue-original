/*
  # Remove specific user safely

  1. Changes
    - Remove user and all related data for a specific email
    - Clean up all references before deletion
    - Use service_role for proper permissions
  
  2. Security
    - Uses service_role for elevated permissions
    - Handles deletion in correct order
    - Cleans up all related records
*/

DO $$ 
DECLARE
    v_user_id uuid;
    v_auth_id uuid;
BEGIN
    -- Get user IDs
    SELECT id, auth_id INTO v_user_id, v_auth_id
    FROM public.users
    WHERE email = 'admin@dengue.com';

    IF v_user_id IS NOT NULL THEN
        -- First remove references in report_actions
        DELETE FROM report_actions WHERE actor_id = v_user_id;
        
        -- Then remove references in dengue_reports
        DELETE FROM dengue_reports WHERE user_id = v_user_id;
        
        -- Delete from public.users
        DELETE FROM public.users WHERE id = v_user_id;
        
        -- Finally delete from auth.users if auth_id exists
        IF v_auth_id IS NOT NULL THEN
            DELETE FROM auth.users WHERE id = v_auth_id;
        END IF;
    END IF;
END $$;