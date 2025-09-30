@echo off
REM 🚀 Script de Download para Windows
REM Execute este arquivo .bat para baixar o projeto

echo 🚀 Iniciando download do Sistema de Monitoramento de Dengue...

REM Criar estrutura de pastas
mkdir sistema-dengue\src\components 2>nul
mkdir sistema-dengue\src\contexts 2>nul
mkdir sistema-dengue\src\layouts 2>nul
mkdir sistema-dengue\src\lib 2>nul
mkdir sistema-dengue\src\pages 2>nul
mkdir sistema-dengue\supabase\migrations 2>nul

cd sistema-dengue

echo 📁 Estrutura de pastas criada!

REM Criar package.json
echo {> package.json
echo   "name": "sistema-monitoramento-dengue",>> package.json
echo   "private": true,>> package.json
echo   "version": "0.0.0",>> package.json
echo   "type": "module",>> package.json
echo   "scripts": {>> package.json
echo     "dev": "vite",>> package.json
echo     "build": "vite build",>> package.json
echo     "lint": "eslint .",>> package.json
echo     "preview": "vite preview">> package.json
echo   },>> package.json
echo   "dependencies": {>> package.json
echo     "@supabase/supabase-js": "^2.39.7",>> package.json
echo     "lucide-react": "^0.344.0",>> package.json
echo     "react": "^18.3.1",>> package.json
echo     "react-dom": "^18.3.1",>> package.json
echo     "react-router-dom": "^6.22.2",>> package.json
echo     "react-leaflet": "^4.2.1",>> package.json
echo     "leaflet": "^1.9.4",>> package.json
echo     "react-leaflet-cluster": "^2.1.0",>> package.json
echo     "recharts": "^2.12.2",>> package.json
echo     "zod": "^3.22.4",>> package.json
echo     "react-hook-form": "^7.51.0",>> package.json
echo     "@hookform/resolvers": "^3.3.4",>> package.json
echo     "react-toastify": "^10.0.4",>> package.json
echo     "compressorjs": "^1.2.1",>> package.json
echo     "react-google-recaptcha": "^3.1.0",>> package.json
echo     "react-datepicker": "^6.2.0">> package.json
echo   },>> package.json
echo   "devDependencies": {>> package.json
echo     "@vitejs/plugin-react": "^4.3.1",>> package.json
echo     "typescript": "^5.5.3",>> package.json
echo     "vite": "^5.4.2",>> package.json
echo     "tailwindcss": "^3.4.1">> package.json
echo   }>> package.json
echo }>> package.json

REM Criar .env.example
echo # 🔧 CONFIGURAÇÃO DO SUPABASE> .env.example
echo # Substitua pelos dados do seu projeto:>> .env.example
echo.>> .env.example
echo VITE_SUPABASE_URL=https://seu-projeto.supabase.co>> .env.example
echo VITE_SUPABASE_ANON_KEY=sua_chave_anon_aqui>> .env.example

REM Criar README.md
echo # 🦟 Sistema de Monitoramento de Dengue> README.md
echo.>> README.md
echo Sistema completo para denúncias e monitoramento de focos de dengue.>> README.md
echo.>> README.md
echo ## 🚀 Como Rodar>> README.md
echo.>> README.md
echo 1. npm install>> README.md
echo 2. cp .env.example .env>> README.md
echo 3. Configure o .env>> README.md
echo 4. Execute database-setup.sql no Supabase>> README.md
echo 5. npm run dev>> README.md
echo.>> README.md
echo ## 🔑 Login>> README.md
echo Email: admin@sistema.com>> README.md
echo Senha: Admin@123456>> README.md

echo ✅ Arquivos básicos criados!

echo.
echo 🎉 DOWNLOAD CONCLUÍDO!
echo.
echo 📋 Próximos passos:
echo 1. npm install
echo 2. copy .env.example .env
echo 3. Configure o .env
echo 4. Execute database-setup.sql no Supabase
echo 5. npm run dev
echo.
echo 🔑 Login: admin@sistema.com / Admin@123456

pause