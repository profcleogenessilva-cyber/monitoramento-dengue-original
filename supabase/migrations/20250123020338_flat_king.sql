/*
  # Enhanced admin user removal

  1. Changes
    - Remove admin user and all related data
    - Handle auth.identities first
    - Use service_role explicitly
    - Clean up all references
  
  2. Security
    - Uses service_role for elevated permissions
    - Handles deletion in correct order
    - Ensures complete cleanup
*/

DO $$ 
DECLARE
    v_user_id uuid;
    v_auth_id uuid;
BEGIN
    -- Set role to service_role for elevated permissions
    SET LOCAL ROLE service_role;

    -- Get user IDs
    SELECT id, auth_id INTO v_user_id, v_auth_id
    FROM public.users
    WHERE email = 'admin@example.com';

    IF v_user_id IS NOT NULL THEN
        -- First remove from auth.identities
        DELETE FROM auth.identities 
        WHERE user_id = v_auth_id;

        -- Remove references in report_actions
        DELETE FROM report_actions 
        WHERE actor_id = v_user_id;
        
        -- Remove references in dengue_reports
        DELETE FROM dengue_reports 
        WHERE user_id = v_user_id;
        
        -- Delete from public.users
        DELETE FROM public.users 
        WHERE id = v_user_id;
        
        -- Finally delete from auth.users
        IF v_auth_id IS NOT NULL THEN
            DELETE FROM auth.users 
            WHERE id = v_auth_id;
        END IF;
    END IF;

    -- Reset role
    RESET ROLE;
END $$;