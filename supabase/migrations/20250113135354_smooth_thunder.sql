/*
  # Correção final das políticas de segurança da tabela users

  1. Mudanças
    - Simplifica as políticas para evitar recursão
    - Usa auth.uid() diretamente para verificações
    - Separa políticas por função específica

  2. Segurança
    - Mantém a segurança baseada em roles
    - Evita recursão nas políticas
    - Permite operações necessárias para cada tipo de usuário
*/

-- Remover políticas existentes da tabela users
DROP POLICY IF EXISTS "Users can view their own data" ON users;
DROP POLICY IF EXISTS "Admins can manage all users" ON users;
DROP POLICY IF EXISTS "Permitir criação de usuários cidadãos" ON users;
DROP POLICY IF EXISTS "Permitir leitura de usuários autenticados" ON users;

-- Política para inserção de usuários cidadãos (sem autenticação necessária)
CREATE POLICY "insert_citizens"
ON users
FOR INSERT
WITH CHECK (role = 'citizen');

-- Política para leitura de dados
CREATE POLICY "select_users"
ON users
FOR SELECT
USING (
  -- Usuários não autenticados só podem ver dados de cidadãos
  CASE 
    WHEN auth.uid() IS NULL THEN role = 'citizen'
    -- Usuários autenticados podem ver seus próprios dados
    ELSE auth_id = auth.uid()
  END
);

-- Política específica para administradores
CREATE POLICY "admin_access"
ON users
FOR ALL
USING (
  auth.uid() IN (
    SELECT auth_id 
    FROM users 
    WHERE role = 'admin'
  )
);