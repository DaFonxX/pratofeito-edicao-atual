# App de Windows do PratoFeito (Electron)

Um programa de Windows com janela, ícone e atalho próprios, independente do navegador. As telas ficam dentro do programa. Os dados vêm do servidor no Render, como no app Android.

## Gerar

Na pasta do projeto:

```
npm install
npx install-electron
npm run desktop:exe
```

Sai o arquivo **`dist-desktop\PratoFeito-Windows-<versão>.zip`**. A pasta `dist-desktop\win-unpacked` tem o programa já descompactado.

Para só abrir e testar, sem gerar nada: `npm run desktop:run`.

## Instalar em outro computador

1. Copie o `.zip` e clique com o botão direito → **Extrair tudo**. Use uma pasta fixa, por exemplo `C:\Users\<você>\AppData\Local\Programs\PratoFeito`.
2. Abra `PratoFeito.exe`. Para criar um atalho: botão direito → **Mostrar mais opções → Enviar para → Área de trabalho**.
3. Se aparecer **"O Windows protegeu o computador"**, clique em **Mais informações → Executar assim mesmo**. O aviso aparece porque o programa não tem certificado de assinatura, que é pago.

### Por que .zip e não um instalador .exe

Neste computador, o **Controle Inteligente de Aplicativos** do Windows 11 está ligado e bloqueia executáveis sem assinatura digital. Ele bloqueou a etapa em que o NSIS gera o desinstalador. Em computadores sem esse controle, dá para gerar o instalador:

```
npx electron-builder --win nsis --x64
```

## Segurança

- **Login por token, sem cookies**, como no Android. O servidor só libera chamadas da origem `app://pratofeito`.
- **Isolamento das telas** (`contextIsolation`, `sandbox`, sem `nodeIntegration`). O JavaScript das telas não tem acesso ao Windows, aos arquivos nem ao Node.
- **Navegação travada.** O app não sai de `app://pratofeito`. Links externos HTTPS abrem no navegador padrão, e o resto é bloqueado.
- **Permissões negadas.** Câmera, microfone, localização e notificações ficam todas recusadas.
- **Electron Fuses.** O executável não aceita ser usado como Node (`runAsNode`), ignora `NODE_OPTIONS` e `--inspect`, confere a integridade do pacote `app.asar` e só carrega o app de dentro dele.
- **CSP.** Só roda o JavaScript que veio dentro do programa, e só há conexão com a API.
- **DevTools desligado** na versão empacotada.
- **Uma instância só.** Abrir de novo só traz a janela já aberta para a frente.

## Atualizar

- **Mudou só o servidor?** Basta `git push`.
- **Mudou as telas (`public/`)?** Rode `npm run desktop:exe` de novo e substitua a pasta do programa.
