# GIRO 360 — protótipo inicial

Painel responsivo para organizar a produção de YouTube Shorts de notícias. Esta versão é somente a interface demonstrativa: ainda não coleta notícias, não chama IA, não gera áudio/vídeo e não publica no YouTube.

## Requisitos
- Node.js 20 ou superior
- npm

## Rodar localmente
```bash
npm install
npm run dev
```
Abra o endereço mostrado no terminal. Para testar no celular, conecte os dois dispositivos à mesma rede Wi-Fi e abra no celular o endereço de rede informado pelo Vite (com `--host 0.0.0.0`).

## Gerar versão de produção
```bash
npm run build
```
A pasta `dist/` será publicada em hospedagem estática, como Cloudflare Pages.

## Próximas etapas
1. Criar projeto Supabase e tabelas para fontes, notícias, roteiros, renderizações e aprovações.
2. Criar automações n8n para RSS, deduplicação e fila de revisão.
3. Integrar modelo de IA no backend para roteiros com citações e links das fontes.
4. Integrar serviço de voz e renderização FFmpeg.
5. Integrar YouTube Data API com publicação somente após aprovação explícita.

Nunca coloque chaves privadas de API no código do navegador. Use variáveis de ambiente e funções de backend.
