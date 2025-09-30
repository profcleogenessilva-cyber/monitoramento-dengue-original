-- Delete users using direct SQL with security definer function
CREATE OR REPLACE FUNCTION delete_auth_users()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    -- Delete from auth.users
    DELETE FROM auth.users
    WHERE id IN (
        '96b64e05-16e7-4932-8e0b-69574424b0ba',
        '070ec27a-dc9f-4122-9ea9-9826df008362',
        'a7bfbafb-92e2-49b5-a2f3-09a03e4a59c9'
    );
END;
$$;

DO $$ 
DECLARE
    v_user_record RECORD;
BEGIN
    -- First, remove any references in report_actions and dengue_reports
    FOR v_user_record IN (
        SELECT id 
        FROM public.users 
        WHERE auth_id IN (
            '96b64e05-16e7-4932-8e0b-69574424b0ba',
            '070ec27a-dc9f-4122-9ea9-9826df008362',
            'a7bfbafb-92e2-49b5-a2f3-09a03e4a59c9'
        )
    ) LOOP
        -- Remove report actions
        DELETE FROM report_actions 
        WHERE actor_id = v_user_record.id;
        
        -- Remove dengue reports
        DELETE FROM dengue_reports 
        WHERE user_id = v_user_record.id;
    END LOOP;

    -- Remove from public.users
    DELETE FROM public.users 
    WHERE auth_id IN (
        '96b64e05-16e7-4932-8e0b-69574424b0ba',
        '070ec27a-dc9f-4122-9ea9-9826df008362',
        'a7bfbafb-92e2-49b5-a2f3-09a03e4a59c9'
    );

    -- Call the function to delete auth users
    PERFORM delete_auth_users();
END $$;

-- Clean up the function after use
DROP FUNCTION IF EXISTS delete_auth_users();