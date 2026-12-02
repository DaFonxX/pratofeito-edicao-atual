# Como colocar o PratoFeito na Google Play

> **Novo:** existe um app Android independente do Chrome, feito com Capacitor. Veja [APP-ANDROID.md](APP-ANDROID.md). Este guia descreve o pacote TWA, que abre o site dentro do Chrome.

O app da Play Store é o próprio site, aberto em tela cheia num pacote Android (TWA, Trusted Web Activity). Toda atualização publicada no site aparece no app na hora, sem enviar versão nova para a loja.

## Custos

| Item | Valor |
|---|---|
| Conta de desenvolvedor Google Play | **US$ 25, pagos uma vez** (cartão de crédito ou débito internacional) |
| Gerar o app (PWABuilder) | Grátis |
| APK para instalar direto, sem loja | Grátis |

Para a Google, o dono da conta precisa ter 18 anos ou mais. Se for menor, um responsável cria a conta.

## 1. Gerar o pacote Android

1. Abra <https://www.pwabuilder.com> e cole `https://pratofeito-abil.onrender.com`. Antes, abra o site uma vez para o Render "acordar".
2. Clique em **Package for stores** → **Android** → **Generate Package**.
3. Em **Package ID**, use `app.onrender.pratofeito_abil.twa` (ou outro, mas ele nunca mais pode mudar).
4. Em **Signing key**, deixe **Create new**. Preencha nome e senha e **anote a senha**.
5. Baixe o `.zip`. Dentro dele:
   - `*.aab`: o arquivo que vai para a Play Store;
   - `*.apk`: para instalar direto num celular (pode mandar por WhatsApp);
   - `signing.keystore` e `signing-key-info.txt`: **a chave do app**. Guarde em lugar seguro (pendrive, Google Drive). Sem ela, você nunca mais consegue atualizar o app. Não mande para ninguém;
   - `assetlinks.json`: o arquivo que liga o app ao site.

## 2. Ligar o app ao site (tela cheia, sem barra de endereço)

Abra o `assetlinks.json` e copie dois valores:
- `package_name` (exemplo: `app.onrender.pratofeito_abil.twa`)
- o código em `sha256_cert_fingerprints` (exemplo: `AB:CD:12:...`, com 32 pares)

No Render, abra o serviço **pratofeito** → **Environment** → **Add Environment Variable**:

| Key | Value |
|---|---|
| `ANDROID_PACKAGE` | o `package_name` |
| `ANDROID_CERT_SHA256` | a impressão digital. Na Play Store, a Google assina o app com outra chave, que aparece em **Play Console → Teste e lançamento → Configuração → Integridade do app → Certificado da chave de assinatura do app**. Coloque as duas, separadas por vírgula |

Salve. O Render reinicia sozinho. Confira em `https://pratofeito-abil.onrender.com/.well-known/assetlinks.json`.

## 3. Publicar na Play Store

1. Crie a conta em <https://play.google.com/console> e pague os US$ 25. A Google pede documento e confirma a identidade, o que leva de 1 a 3 dias.
2. **Criar app** → nome "PratoFeito", idioma Português (Brasil), tipo **App**, **Gratuito**.
3. Preencha o **Painel do app**:
   - **Política de privacidade:** `https://pratofeito-abil.onrender.com/privacidade`
   - **Acesso ao app:** "Todas as funcionalidades sem restrições". Informe a conta de demonstração `cliente@demo.com` / `Prato#2026` para o revisor.
   - **Anúncios:** não
   - **Classificação de conteúdo:** questionário (categoria "Compras/Comida"), resultado Livre
   - **Público-alvo:** 18+ (o app tem compras)
   - **Segurança dos dados:** coleta nome, e-mail, telefone e endereço, para o funcionamento do app; dados criptografados em trânsito; o usuário pode pedir exclusão (Minha conta → Excluir conta)
4. **Página da loja:** descrição curta, descrição completa, ícone 512×512 (`public/assets/img/icon-512.png`), imagem de destaque 1024×500 e pelo menos 2 capturas de tela do celular.
5. **Teste fechado (obrigatório para contas pessoais novas):** crie uma faixa de teste fechado, envie o `.aab`, adicione **12 testadores** (e-mails do Gmail dos colegas) e deixe rodando **14 dias**, com eles usando o app.
6. Depois dos 14 dias, peça o **acesso à produção** no Play Console, envie o `.aab` na faixa **Produção** e mande para revisão (de 1 a 7 dias).

## Atualizações

As mudanças no site entram no app automaticamente. Só é preciso gerar um `.aab` novo, com número de versão maior, se mudar o ícone, o nome ou o pacote.
