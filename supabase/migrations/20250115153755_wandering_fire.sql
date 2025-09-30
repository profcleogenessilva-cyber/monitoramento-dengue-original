/*
  # Adicionar coluna de email à tabela users

  1. Alterações
    - Adiciona coluna `email` à tabela `users`
    - Adiciona índice único para email
    - Atualiza políticas de segurança

  2. Segurança
    - Mantém RLS ativo
    - Atualiza políticas para incluir email
*/

-- Adicionar coluna de email
ALTER TABLE users ADD COLUMN IF NOT EXISTS email TEXT UNIQUE;

-- Atualizar políticas existentes
DROP POLICY IF EXISTS "citizen_insert_policy" ON users;
DROP POLICY IF EXISTS "user_read_policy" ON users;
DROP POLICY IF EXISTS "admin_update_policy" ON users;

-- Nova política para inserção de cidadãos
CREATE POLICY "citizen_insert_policy"
ON users
FOR INSERT
WITH CHECK (role = 'citizen');

-- Política para leitura
CREATE POLICY "user_read_policy"
ON users
FOR SELECT
USING (
  CASE 
    WHEN auth.uid() IS NULL THEN role = 'citizen'
    ELSE true
  END
);

-- Política para atualização (apenas admin e próprio usuário)
CREATE POLICY "admin_update_policy"
ON users
FOR UPDATE
USING (
  auth.uid() IN (
    SELECT auth_id 
    FROM users 
    WHERE role = 'admin'
  ) OR 
  auth_id = auth.uid()
);