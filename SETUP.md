# 🚀 Guia de Configuração Rápida

## 📋 Checklist de Instalação

### ✅ Passo 1: Preparar o Ambiente
- [ ] Node.js instalado (versão 18+)
- [ ] VS Code instalado
- [ ] Conta no Supabase criada

### ✅ Passo 2: Configurar o Projeto
1. **Extrair o projeto**
   ```bash
   # Extraia o arquivo ZIP em uma pasta
   # Abra a pasta no VS Code
   ```

2. **Instalar dependências**
   ```bash
   npm install
   ```

3. **Configurar variáveis de ambiente**
   - Renomeie `.env.example` para `.env`
   - Edite o arquivo com suas credenciais do Supabase

### ✅ Passo 3: Configurar o Supabase

1. **Criar novo projeto**
   - Acesse [supabase.com](https://supabase.com)
   - Clique em "New Project"
   - Escolha um nome e senha

2. **Executar script do banco**
   - No Supabase, vá em "SQL Editor"
   - Copie todo o conteúdo do arquivo `database-setup.sql`
   - Cole no editor e clique "RUN"
   - Aguarde as mensagens de sucesso

3. **Criar bucket para fotos**
   - Vá em "Storage"
   - Clique "Create a new bucket"
   - Nome: `dengue-photos`
   - Marque como público ✅
   - Clique "Create bucket"

4. **Copiar credenciais**
   - Vá em "Settings" > "API"
   - Copie "Project URL" e "anon public key"
   - Cole no arquivo `.env`

### ✅ Passo 4: Testar o Sistema

1. **Iniciar o projeto**
   ```bash
   npm run dev
   ```

2. **Acessar o sistema**
   - Portal Público: http://localhost:5173
   - Portal Admin: http://localhost:5173/admin-portal/login

3. **Testar login admin**
   - Email: `admin@sistema.com`
   - Senha: `Admin@123456`

## 🎯 Resultado Esperado

Se tudo deu certo, você deve conseguir:
- ✅ Acessar a página inicial
- ✅ Fazer login no portal administrativo
- ✅ Ver o dashboard com dados
- ✅ Fazer uma denúncia de teste

## 🆘 Problemas Comuns

### ❌ "Failed to fetch"
- Verifique se o arquivo `.env` está configurado
- Confirme se o projeto Supabase está ativo

### ❌ "Invalid login credentials"
- Execute novamente o script `database-setup.sql`
- Verifique se o usuário admin foi criado

### ❌ Erro no upload de fotos
- Confirme se o bucket `dengue-photos` foi criado
- Verifique se está marcado como público

## 📞 Precisa de Ajuda?

1. Verifique o arquivo `README.md`
2. Consulte os logs no console do navegador (F12)
3. Verifique se todos os passos foram seguidos

---

**🎉 Parabéns! Seu sistema está pronto para uso!**