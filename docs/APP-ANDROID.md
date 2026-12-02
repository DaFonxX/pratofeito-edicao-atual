# App Android do PratoFeito (Capacitor)

O app Android é independente do Chrome. As telas do PratoFeito (HTML, CSS e JavaScript) ficam **dentro do APK**. O app abre na hora, com ícone e tela de abertura próprios, e mostra tudo no WebView do Android, um componente do sistema. Só os dados (ofertas, login, pedidos) vêm da internet: do servidor no Render, que usa o banco do Supabase.

| | Site / PWA / TWA | App Capacitor |
|---|---|---|
| Onde ficam as telas | No servidor | Dentro do APK |
| Precisa do Chrome instalado | Sim | Não |
| Abre com o servidor dormindo | Não (tela em branco) | Sim (as telas abrem na hora; os dados chegam quando o servidor acorda) |
| Login | Cookie | Token guardado só no app |

## Gerar o APK (uma vez por versão)

### 1. Instalar o Android Studio
Baixe em <https://developer.android.com/studio> e instale com as opções padrão. Abra uma vez e deixe ele terminar de baixar o "Android SDK" (alguns minutos).

### 2. Gerar o APK
Na pasta do projeto, num terminal:

```
npm install
npm run app:apk
```

O arquivo **`PratoFeito.apk`** aparece na pasta do projeto.

Também dá para fazer pelo Android Studio: `npm run app:build`, depois `npm run app:open`, e no Android Studio **Build → Build App Bundle(s) / APK(s) → Build APK(s)**.

### 3. Instalar no celular
Mande o `PratoFeito.apk` para o celular (cabo USB, Google Drive ou WhatsApp para você mesmo). Toque no arquivo e permita **"Instalar apps desconhecidos"** quando o Android pedir.

## Quando mudar alguma coisa

- **Mudou o servidor (`server/`)?** Basta `git push`: o Render publica sozinho e o app já usa a versão nova.
- **Mudou as telas (`public/`)?** Gere o APK de novo (`npm run app:apk`) e reinstale, porque as telas ficam dentro do app.

## Endereço da API

O app fala com `https://pratofeito-abil.onrender.com`. Para usar outro endereço:

```
PF_API_ORIGIN=https://outro-endereco.onrender.com npm run app:apk
```

## Segurança

- **Login por token.** No app, o login devolve um token que é guardado só no app e enviado no cabeçalho `Authorization`. O navegador nunca manda esse cabeçalho sozinho para outro site, então não existe CSRF. No modo app, o servidor ignora cookies de propósito.
- **CORS restrito.** O servidor só libera chamadas vindas da origem do app (`https://localhost`, que existe só dentro do APK). Não libera cookies entre sites (`Access-Control-Allow-Credentials` desligado). Outros sites continuam bloqueados. Para mudar a lista, use a variável `APP_ORIGINS` no Render.
- **Política de conteúdo (CSP) no app.** Só roda o JavaScript que veio dentro do APK, e só há conexão com o próprio app e com a API.
- **Sem backup do token.** O backup automático do Android está desligado, então o token não vai para a nuvem do Google nem passa para outro aparelho.
- **Só HTTPS.** O app não aceita conexões sem criptografia (`allowMixedContent: false`).
- **Sair** apaga o token no app e invalida a sessão no servidor.

## Play Store (opcional)

Para publicar, gere um **App Bundle assinado** no Android Studio: **Build → Generate Signed App Bundle / APK**. Crie uma chave de assinatura e **guarde a chave e a senha**: sem elas, não dá para atualizar o app depois. A conta de desenvolvedor custa US$ 25, paga uma vez. O resto do processo está em [PLAYSTORE.md](PLAYSTORE.md).
