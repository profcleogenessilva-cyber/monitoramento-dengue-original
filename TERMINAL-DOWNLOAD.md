# 💻 Download via Terminal

## 🐧 Linux/Mac:
```bash
# Baixar e executar o script
curl -O https://sistema-de-monitoram-fije.bolt.host/download-project.sh
chmod +x download-project.sh
./download-project.sh
```

## 🪟 Windows (PowerShell):
```powershell
# Baixar e executar
Invoke-WebRequest -Uri "https://sistema-de-monitoram-fije.bolt.host/download-project.bat" -OutFile "download-project.bat"
.\download-project.bat
```

## 📋 Ou copie e cole este comando:

### Linux/Mac:
```bash
mkdir -p sistema-dengue/{src/{components,contexts,layouts,lib,pages},supabase/migrations} && cd sistema-dengue && echo '{"name":"sistema-monitoramento-dengue","private":true,"version":"0.0.0","type":"module","scripts":{"dev":"vite","build":"vite build","preview":"vite preview"},"dependencies":{"@supabase/supabase-js":"^2.39.7","lucide-react":"^0.344.0","react":"^18.3.1","react-dom":"^18.3.1","react-router-dom":"^6.22.2","react-leaflet":"^4.2.1","leaflet":"^1.9.4","react-leaflet-cluster":"^2.1.0","recharts":"^2.12.2","zod":"^3.22.4","react-hook-form":"^7.51.0","@hookform/resolvers":"^3.3.4","react-toastify":"^10.0.4","compressorjs":"^1.2.1","react-google-recaptcha":"^3.1.0","react-datepicker":"^6.2.0"},"devDependencies":{"@vitejs/plugin-react":"^4.3.1","typescript":"^5.5.3","vite":"^5.4.2","tailwindcss":"^3.4.1"}}' > package.json && echo 'VITE_SUPABASE_URL=https://seu-projeto.supabase.co
VITE_SUPABASE_ANON_KEY=sua_chave_anon_aqui' > .env.example && echo '# Sistema de Monitoramento de Dengue

## Como usar:
1. npm install
2. cp .env.example .env
3. Configure o .env
4. npm run dev

Login: admin@sistema.com / Admin@123456' > README.md
```

## 🎯 Depois de baixar:
1. `npm install`
2. `cp .env.example .env` (configure suas credenciais)
3. Execute `database-setup.sql` no Supabase
4. `npm run dev`

## 🔑 Credenciais:
- **Email**: admin@sistema.com
- **Senha**: Admin@123456