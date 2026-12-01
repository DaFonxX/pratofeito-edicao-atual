# Como colocar o PratoFeito no ar

O site tem duas partes:

| Parte | Onde fica | O que faz |
|---|---|---|
| Banco de dados | **Supabase**, projeto `pratofeito-app` (EUA, Virgínia) | Guarda usuários, lojas, ofertas e pedidos |
| Servidor | **Render**, serviço `pratofeito` (EUA, Virgínia) | Roda o Node.js e entrega o site |

O banco já está criado, com as tabelas, as regras de segurança e os dados de demonstração. Falta publicar o servidor no Render, uma vez só.

## 1. Criar o serviço no Render (uma vez)

1. Entre em <https://render.com> e clique em **Get Started**. Escolha **GitHub** para entrar com a sua conta `DaFonxX`.
2. No painel, clique em **New +** → **Blueprint**.
3. Autorize o Render a ver o repositório **pratofeito-edicao-atual** e selecione-o.
4. O Render lê o arquivo `render.yaml` e mostra o serviço `pratofeito`. Ele pede três valores:
   - **DATABASE_URL**: abra o arquivo `.env` na pasta do projeto, no seu computador, e copie tudo o que vem depois de `DATABASE_URL=`. Esse arquivo não vai para o GitHub.
   - **ADMIN_EMAIL**: o seu e-mail, que vira o login de administrador.
   - **ADMIN_PASSWORD**: uma senha forte só sua, com 12 caracteres ou mais, misturando palavras e números.
5. Clique em **Apply**. A primeira publicação leva uns 3 minutos.
6. Quando aparecer **Live**, o endereço do site fica no topo, por exemplo `https://pratofeito.onrender.com`.

Depois disso, todo `git push` na branch `main` publica sozinho.

## 2. Testar

- Abra o endereço. A vitrine deve mostrar as ofertas das 9 lojas.
- Em **Entrar**, use os botões de demonstração (cliente e restaurante, senha `Prato#2026`).
- Entre com o seu `ADMIN_EMAIL` para ver os relatórios da plataforma.
- `https://SEU-ENDERECO/api/health` deve responder `"database":"ok"`.

## 3. Instalar como app

O PratoFeito é um PWA: dá para instalar e ele abre em tela cheia, com ícone próprio, como um app.

- **Android (Chrome):** abra o site → menu ⋮ → **Instalar app** (ou "Adicionar à tela inicial").
- **iPhone (Safari):** abra o site → botão Compartilhar → **Adicionar à Tela de Início**.
- **Computador (Chrome/Edge):** ícone de instalar na barra de endereço.

## Planos grátis: o que saber

- **Render grátis "dorme" depois de 15 minutos sem visitas.** O primeiro acesso depois disso leva uns 30 a 50 segundos. Antes de apresentar, abra o site uma vez para acordar.
- **Supabase grátis pausa o projeto depois de 7 dias sem uso.** Se o site mostrar erro de banco, entre em <https://supabase.com/dashboard>, abra o projeto `pratofeito-app` e clique em **Restore**.
- O projeto `pratofeito` (região São Paulo) no Supabase foi o primeiro teste e não é usado. Pode ser excluído em **Project Settings → General → Delete project**.

## Segurança do banco

- O site entra no banco com o usuário `pratofeito_app`. Ele só pode ler e gravar nas tabelas do esquema `app`. Não consegue apagar tabelas, criar outras nem mexer no resto do Supabase.
- As tabelas não aparecem na API pública do Supabase (só o esquema `public` aparece). Mesmo assim, todas têm RLS ligado, com acesso liberado só para `pratofeito_app`.
- A conexão é criptografada e o servidor confere o certificado do Supabase (`server/db/supabase-ca.pem`).
- A senha do banco só existe no `.env` do seu computador e nas variáveis do Render. **Nunca** coloque essa senha no GitHub, no código ou em mensagens.

### Trocar a senha do banco (se vazar)

No Supabase, abra **SQL Editor** e rode:

```sql
ALTER ROLE pratofeito_app PASSWORD 'uma-senha-nova-bem-longa';
```

Depois troque a senha dentro de `DATABASE_URL` no Render (**Environment**) e no seu `.env`.

## Rodar no computador apontando para o Supabase

Com o `.env` contendo `DATABASE_URL`, basta `npm start` (ou `iniciar.bat`). Sem `DATABASE_URL`, o site usa um banco embutido e separado, em `data/pgdata`.
