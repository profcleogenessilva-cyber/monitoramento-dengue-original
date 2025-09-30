# 🌐 Guia de Deploy

## 🚀 Deploy Automático (Recomendado)

### Bolt Hosting
O projeto já está configurado para deploy automático no Bolt Hosting.

**Link atual**: https://sistema-de-monitoram-fije.bolt.host

### Como fazer novo deploy:
1. Faça suas alterações no código
2. O deploy será automático quando você salvar

## 🔧 Deploy Manual

### Netlify
1. Execute `npm run build`
2. Faça upload da pasta `dist` no Netlify
3. Configure as variáveis de ambiente no painel

### Vercel
1. Conecte seu repositório Git
2. Configure as variáveis de ambiente
3. Deploy automático a cada commit

### Outras Plataformas
O projeto é compatível com qualquer hosting que suporte sites estáticos:
- GitHub Pages
- Firebase Hosting
- AWS S3 + CloudFront
- DigitalOcean App Platform

## ⚙️ Configurações Importantes

### Variáveis de Ambiente
Sempre configure estas variáveis no seu provedor de hosting:
```
VITE_SUPABASE_URL=sua_url_aqui
VITE_SUPABASE_ANON_KEY=sua_chave_aqui
```

### Configuração do Supabase
Após o deploy, atualize no Supabase:
1. Settings > API
2. Site URL: `https://seu-dominio.com`
3. Additional URLs: `https://seu-dominio.com`

### Redirecionamentos
Para SPAs (Single Page Applications), configure:
- Netlify: arquivo `_redirects` já incluído
- Vercel: arquivo `vercel.json` já incluído
- Outros: redirecione todas as rotas para `index.html`

## 🔒 Configurações de Segurança

### CORS
Configure no Supabase para aceitar requisições do seu domínio.

### HTTPS
Sempre use HTTPS em produção para:
- Segurança dos dados
- Funcionamento da geolocalização
- Melhor SEO

## 📊 Monitoramento

### Analytics
Adicione Google Analytics ou similar para monitorar:
- Número de denúncias
- Regiões mais ativas
- Performance do sistema

### Logs
Configure logs para monitorar:
- Erros de upload
- Falhas de autenticação
- Performance das consultas

---

**🎯 Seu sistema está pronto para produção!**