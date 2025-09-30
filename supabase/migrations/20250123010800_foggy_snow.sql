-- Add delete policy for admin users
CREATE POLICY "admin_delete_policy"
ON public.users
FOR DELETE
USING (
  EXISTS (
    SELECT 1 FROM users
    WHERE users.auth_id = auth.uid()
    AND users.role = 'admin'
  )
);

-- Add cascade delete trigger
CREATE OR REPLACE FUNCTION delete_auth_user()
RETURNS TRIGGER AS $$
BEGIN
  -- Delete from auth.users if exists
  DELETE FROM auth.users WHERE id = OLD.auth_id;
  RETURN OLD;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER cascade_delete_user
BEFORE DELETE ON public.users
FOR EACH ROW
EXECUTE FUNCTION delete_auth_user();