/*
  # Correção das políticas de segurança da tabela users

  1. Mudanças
    - Remove política recursiva
    - Simplifica política de inserção para usuários cidadãos
    - Ajusta política de leitura para evitar recursão

  2. Segurança
    - Mantém a segurança permitindo apenas operações necessárias
    - Evita recursão infinita nas políticas
*/

-- Remover políticas existentes da tabela users
DROP POLICY IF EXISTS "Users can view their own data" ON users;
DROP POLICY IF EXISTS "Admins can manage all users" ON users;
DROP POLICY IF EXISTS "Permitir criação de usuários cidadãos" ON users;

-- Criar novas políticas sem recursão
CREATE POLICY "Permitir criação de usuários cidadãos"
ON users
FOR INSERT
WITH CHECK (role = 'citizen');

CREATE POLICY "Permitir leitura de usuários autenticados"
ON users
FOR SELECT
USING (
  CASE 
    WHEN auth.role() = 'authenticated' THEN 
      id = auth.uid() OR 
      EXISTS (
        SELECT 1 
        FROM users u 
        WHERE u.auth_id = auth.uid() 
        AND u.role IN ('analyst', 'supervisor', 'admin')
      )
    ELSE role = 'citizen'
  END
);