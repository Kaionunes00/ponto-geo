---
name: verificar
description: Roda todas as verificações do projeto (testes do back-end no Docker, build do módulo web, flutter analyze e flutter test do app) e devolve um resumo "pode entrar / não pode entrar" com o que falhou e onde. Use antes de commitar, de abrir um Pull Request ou de aprovar um PR. Aceita como argumento "backend", "web" ou "mobile" para rodar só uma parte.
---

# /verificar — tudo passa?

Rode as verificações abaixo **a partir da raiz do repositório** e devolva o resumo no formato do fim.
Se o usuário passou um argumento (`backend`, `web` ou `mobile`), rode só essa parte.
Não altere código nem dados para "fazer passar": só execute e relate. Responda em português.

## 1. Back-end (API + banco)

Pré-requisito: Docker Desktop ligado (`docker info` responde). Se não estiver, marque a parte como
**não verificada** e diga para ligar o Docker.

```bash
docker compose --profile test run --rm test
```

- Usa o banco `ponto_geo_test`: **não** mexe nos dados da demonstração.
- Sobe o MySQL e as migrations sozinho se não estiverem no ar (pode levar ~1 min na primeira vez).
- Passou: a saída termina com `Tests: N passed, N total` e nenhuma linha `FAIL`. Hoje são **173** testes;
  se o número cair, avise (teste apagado?).
- Falhou: liste cada `●` (nome do teste) com a mensagem `Expected/Received` resumida e o arquivo de teste.
- Mudou `backend/package.json`? Antes, rode `docker compose build test` para a imagem ter as dependências novas.

## 2. Módulo web

```bash
cd web
npm install          # só se node_modules não existir ou o package-lock.json mudou
npm run build        # typecheck (tsc) + build do Vite
```

- Passou: `✓ built in ...` sem erros de TypeScript.
- Falhou: liste os erros `arquivo.tsx(linha,coluna): error TSxxxx: ...`.

## 3. App do Funcionário (Flutter)

Pré-requisito: `flutter` no PATH (`flutter --version`). Se não estiver, marque como **não verificado**.

```bash
cd mobile
flutter pub get
flutter analyze
flutter test
```

- Passou: `No issues found!` no analyze e `All tests passed!` no test.
- O `flutter analyze` termina com código de erro mesmo quando só há itens `info`: leia a saída, não só o código.
  Qualquer `error` ou `warning` reprova; itens `info` viram "Atenção".
- Não é preciso Android SDK nem celular para estas duas verificações.

## 4. Conferências rápidas (sem rodar nada pesado)

```bash
git status --short
git log origin/main..HEAD --format='%h %s%n%b'
```

- Algum `.env` (que não seja `.env.example`) aparecendo para commit? **Reprova.**
- Alguma mensagem de commit com `Co-Authored-By: Claude` ou "Generated with Claude Code"? **Reprova** (regra do projeto).

## Formato da resposta

Comece com o veredito em uma linha:
**✅ Pode entrar**, **❌ Não pode entrar** ou **⚠️ Verificação incompleta** (alguma parte não pôde rodar).

| Parte | Resultado | Detalhe |
|---|---|---|
| Back-end (Jest) | ✅ 173/173 | 14,7 s |
| Web (build) | ✅ | — |
| App (analyze + test) | ❌ | 2 erros em `lib/screens/home_screen.dart` |
| Conferências | ✅ | — |

Depois, só para o que falhou: o erro resumido, o arquivo e a linha, e uma sugestão de correção em uma frase.
Não cole a saída inteira dos comandos.
Se encontrar falha que não é do código (Docker desligado, porta ocupada, sem internet para `npm install`), diga isso
claramente e não chame de bug.
