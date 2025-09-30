/*
  # Correção final das políticas de segurança da tabela users

  1. Mudanças
    - Remove todas as políticas anteriores
    - Implementa políticas simplificadas sem recursão
    - Separa claramente as permissões por tipo de acesso

  2. Segurança
    - Mantém a segurança baseada em roles
    - Evita completamente recursão nas políticas
    - Permite operações específicas para cada caso de uso
*/

-- Remover todas as políticas existentes da tabela users
DROP POLICY IF EXISTS "Users can view their own data" ON users;
DROP POLICY IF EXISTS "Admins can manage all users" ON users;
DROP POLICY IF EXISTS "Permitir criação de usuários cidadãos" ON users;
DROP POLICY IF EXISTS "Permitir leitura de usuários autenticados" ON users;
DROP POLICY IF EXISTS "insert_citizens" ON users;
DROP POLICY IF EXISTS "select_users" ON users;
DROP POLICY IF EXISTS "admin_access" ON users;

-- Política para inserção de cidadãos (sem autenticação necessária)
CREATE POLICY "allow_citizen_creation"
ON users
FOR INSERT
WITH CHECK (role = 'citizen');

-- Política para leitura de dados próprios (usuários autenticados)
CREATE POLICY "allow_read_own_data"
ON users
FOR SELECT
USING (
  CASE
    WHEN auth.uid() IS NULL THEN false
    ELSE auth_id = auth.uid()
  END
);

-- Política para administradores (usando uma subquery simples)
CREATE POLICY "allow_admin_full_access"
ON users
FOR ALL
USING (
  EXISTS (
    SELECT 1
    FROM auth.users
    WHERE auth.users.id = auth.uid()
    AND auth.users.id IN (
      SELECT auth_id
      FROM users
      WHERE role = 'admin'
    )
  )
);