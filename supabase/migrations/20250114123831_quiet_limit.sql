/*
  # Atualizar políticas de segurança para denúncias

  1. Alterações
    - Remover políticas existentes da tabela dengue_reports
    - Adicionar novas políticas mais permissivas para analistas
    
  2. Segurança
    - Permitir que analistas, supervisores e admins vejam todas as denúncias
    - Permitir que cidadãos vejam apenas suas próprias denúncias
*/

-- Remover políticas existentes
DROP POLICY IF EXISTS "Reports visible to company users" ON dengue_reports;
DROP POLICY IF EXISTS "Anyone can create reports" ON dengue_reports;
DROP POLICY IF EXISTS "Analysts and above can update reports" ON dengue_reports;

-- Política para leitura de denúncias
CREATE POLICY "view_reports_policy"
ON dengue_reports
FOR SELECT
USING (
  -- Analistas, supervisores e admins podem ver todas as denúncias
  EXISTS (
    SELECT 1 FROM users
    WHERE users.auth_id = auth.uid()
    AND users.role IN ('analyst', 'supervisor', 'admin')
  )
  OR
  -- Cidadãos podem ver apenas suas próprias denúncias
  (
    user_id IN (
      SELECT id FROM users
      WHERE users.auth_id = auth.uid()
    )
  )
);

-- Política para criação de denúncias
CREATE POLICY "create_reports_policy"
ON dengue_reports
FOR INSERT
WITH CHECK (true);

-- Política para atualização de denúncias
CREATE POLICY "update_reports_policy"
ON dengue_reports
FOR UPDATE
USING (
  EXISTS (
    SELECT 1 FROM users
    WHERE users.auth_id = auth.uid()
    AND users.role IN ('analyst', 'supervisor', 'admin')
  )
);