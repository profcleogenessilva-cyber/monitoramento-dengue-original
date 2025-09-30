# 🚀 Como Criar o Repositório GitHub

## 📋 Passo a Passo Simples:

### **1. Criar Repositório no GitHub**
1. Acesse [github.com](https://github.com)
2. Clique em **"New repository"** (botão verde)
3. **Nome**: `sistema-monitoramento-dengue`
4. **Descrição**: `Sistema completo para denúncias e monitoramento de focos de dengue`
5. Marque **"Public"** ✅
6. Marque **"Add a README file"** ✅
7. Clique **"Create repository"**

### **2. Clonar no seu computador**
```bash
git clone https://github.com/SEU-USUARIO/sistema-monitoramento-dengue.git
cd sistema-monitoramento-dengue
```

### **3. Copiar os arquivos**
Copie todos os arquivos listados abaixo para a pasta do repositório:

## 📁 Lista Completa de Arquivos para Copiar:

### **Arquivos da Raiz:**
- `package.json`
- `vite.config.ts`
- `tsconfig.json`
- `tsconfig.app.json`
- `tsconfig.node.json`
- `tailwind.config.js`
- `postcss.config.js`
- `eslint.config.js`
- `index.html`
- `.env.example`
- `.gitignore`
- `README.md`
- `SETUP.md`
- `DEPLOY.md`
- `database-setup.sql`

### **Pasta src/ (criar pasta e copiar arquivos):**
- `src/main.tsx`
- `src/App.tsx`
- `src/index.css`
- `src/vite-env.d.ts`

### **Pasta src/components/:**
- `src/components/ClusteredMap.tsx`
- `src/components/ProtectedRoute.tsx`

### **Pasta src/contexts/:**
- `src/contexts/AuthContext.tsx`

### **Pasta src/layouts/:**
- `src/layouts/AdminLayout.tsx`

### **Pasta src/lib/:**
- `src/lib/supabase.ts`
- `src/lib/database.types.ts`

### **Pasta src/pages/:**
- `src/pages/HomePage.tsx`
- `src/pages/CitizenReport.tsx`
- `src/pages/Login.tsx`
- `src/pages/AdminPortal.tsx`
- `src/pages/AnalystDashboard.tsx`
- `src/pages/SupervisorDashboard.tsx`
- `src/pages/AdminDashboard.tsx`

### **4. Fazer commit e push**
```bash
git add .
git commit -m "🎉 Projeto inicial - Sistema de Monitoramento de Dengue"
git push origin main
```

### **5. Baixar como ZIP**
1. No GitHub, clique no botão **"Code"** (verde)
2. Clique em **"Download ZIP"**
3. Extraia e abra no VS Code

## 🎯 **Depois de baixar:**
1. Execute `npm install`
2. Renomeie `.env.example` para `.env`
3. Configure suas credenciais do Supabase
4. Execute `npm run dev`

**Pronto! Projeto funcionando no VS Code!** 🎉