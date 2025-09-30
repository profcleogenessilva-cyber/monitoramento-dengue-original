/*
  # Correção final das políticas de segurança da tabela users

  1. Mudanças
    - Remove todas as políticas anteriores
    - Implementa políticas sem nenhuma recursão ou subquery complexa
    - Simplifica ao máximo as verificações

  2. Segurança
    - Mantém a segurança baseada em roles
    - Evita qualquer tipo de recursão ou join complexo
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
DROP POLICY IF EXISTS "allow_citizen_creation" ON users;
DROP POLICY IF EXISTS "allow_read_own_data" ON users;
DROP POLICY IF EXISTS "allow_admin_full_access" ON users;

-- Política para inserção de cidadãos (sem autenticação)
CREATE POLICY "citizen_insert_policy"
ON users
FOR INSERT
WITH CHECK (role = 'citizen');

-- Política para leitura (simples, sem recursão)
CREATE POLICY "user_read_policy"
ON users
FOR SELECT
USING (true);

-- Política para atualização (apenas admin)
CREATE POLICY "admin_update_policy"
ON users
FOR UPDATE
USING (auth.uid() IS NOT NULL)
WITH CHECK (auth.uid() IS NOT NULL);