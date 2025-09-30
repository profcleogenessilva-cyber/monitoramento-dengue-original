/*
  # Adicionar políticas de segurança para acesso público

  1. Alterações
    - Adicionar política para permitir upload de fotos no bucket dengue-photos
    - Adicionar política para permitir inserção de usuários cidadãos
    - Adicionar política para permitir inserção de denúncias
    
  2. Segurança
    - Permitir upload de fotos sem autenticação
    - Permitir criação de usuários cidadãos sem autenticação
    - Permitir criação de denúncias sem autenticação
*/

-- Permitir inserção de usuários cidadãos sem autenticação
CREATE POLICY "Permitir criação de usuários cidadãos"
ON users
FOR INSERT
WITH CHECK (role = 'citizen');

-- Permitir inserção de denúncias sem autenticação
CREATE POLICY "Permitir criação de denúncias"
ON dengue_reports
FOR INSERT
WITH CHECK (true);

-- Permitir leitura de denúncias pelo próprio usuário
CREATE POLICY "Usuários podem ver suas próprias denúncias"
ON dengue_reports
FOR SELECT
USING (user_id IN (
  SELECT id FROM users WHERE cpf = current_setting('request.jwt.claims')::json->>'sub'
));