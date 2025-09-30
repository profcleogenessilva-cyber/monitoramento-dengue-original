# ⚡ Setup Rápido - 5 Minutos

## 🎯 Para quem tem pressa!

### **1. Criar Repositório GitHub** (2 min)
1. [github.com](https://github.com) → **New repository**
2. Nome: `sistema-monitoramento-dengue`
3. Público ✅ + README ✅
4. **Create repository**

### **2. Baixar e Configurar** (2 min)
```bash
# Clonar
git clone https://github.com/SEU-USUARIO/sistema-monitoramento-dengue.git
cd sistema-monitoramento-dengue

# Copiar TODOS os 25 arquivos do Bolt para esta pasta
# (Ver lista em GITHUB-FILES-LIST.md)

# Instalar
npm install

# Configurar
cp .env.example .env
# Editar .env com credenciais do Supabase
```

### **3. Configurar Supabase** (1 min)
1. **Criar projeto** no Supabase
2. **SQL Editor** → Colar `database-setup.sql` → **RUN**
3. **Storage** → Criar bucket `dengue-photos` (público)
4. **Settings** → **API** → Copiar URL e Key para `.env`

### **4. Testar** (30 seg)
```bash
npm run dev
```

Acesse: http://localhost:5173/admin-portal/login
- Email: `admin@sistema.com`
- Senha: `Admin@123456`

## 🎉 **Pronto! Sistema funcionando!**

### **Funcionalidades:**
✅ Portal público para denúncias  
✅ Portal administrativo  
✅ Upload de fotos  
✅ Mapas interativos  
✅ Dashboard com estatísticas  
✅ Gestão de usuários  
✅ Relatórios exportáveis  

### **Tecnologias:**
- React + TypeScript + Tailwind
- Supabase (PostgreSQL + Auth + Storage)
- Leaflet (Mapas)
- Recharts (Gráficos)

---

**Dúvidas?** Consulte `README.md` ou `SETUP.md` para instruções detalhadas.