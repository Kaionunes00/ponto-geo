# O que falta fazer — guia para a equipe

> Atualizado em 25/11/2026. **Apresentação: 02/12. Entrega do código: 04/12.**
> Quem pegar uma tarefa: escreva seu nome na coluna "Responsável" (pelo GitHub ou avisando no grupo) e marque ✅ quando terminar.

## 1. Onde estamos

O sistema está **quase todo pronto e testado**. O que falta é, principalmente, **testar com um celular de verdade**.

| Parte | Situação | Onde ver |
|---|---|---|
| Back-end (API + banco) | ✅ Pronto. 173 testes automáticos passando | [`backend/`](../backend), [relatório de testes](relatorio-testes.md) |
| Módulo web do Gestor/RH | ✅ Pronto e testado no navegador | [`web/`](../web), [web/README.md](../web/README.md) |
| App do Funcionário (Flutter) | 🟡 Código pronto e compilando (`flutter analyze` sem problemas), **mas nunca rodou num celular** | [`mobile/`](../mobile), [mobile/README.md](../mobile/README.md) |
| Testes de sistema (com celular) | 🔴 Não feitos. O roteiro está pronto | [relatório de testes, seção 7](relatorio-testes.md#7-testes-de-sistema-com-celular-real-pendentes) |
| Roteiro da apresentação | ✅ Escrito. 🔴 Falta ensaiar | [demo.md](demo.md) |

Em uma frase: **sem celular rodando o app, não temos demo.** Por isso as tarefas A e B abaixo são as mais urgentes.

## 2. Lista de tarefas

| # | Tarefa | Prazo | Responsável | Depende de | Feito |
|---|---|---|---|---|---|
| A | Preparar uma máquina para rodar o app (Flutter + Android Studio) | 27/11 | | — | ☐ |
| B | Rodar o app no celular contra a API e fazer o teste de ponta a ponta | 29/11 | | A | ☐ |
| C | Pegar a coordenada real da Sede (prédio da apresentação) | 28/11 | | — | ☐ |
| D | Testes de sistema: calibrar o raio, medir o tempo, contar os toques | 30/11 | | B, C | ☐ |
| E | Ensaio cronometrado da demo + gravar o vídeo de reserva | 01/12 | | B, C, D | ☐ |
| F | Preencher nomes nos documentos (responsável pelos testes, papéis da demo) | 01/12 | | — | ☐ |
| G | GitHub: aceitar o convite do repositório | já | todos | — | ☐ |
| H | GitHub: proteger a `main` (PR revisado para entrar) | 27/11 | Kaio (dono do repo) | G | ☐ |
| I | (Opcional) Testes automáticos no GitHub (GitHub Actions) | 28/11 | | — | ☐ |

De 02/12 a 04/12: **só correções**. Nada de funcionalidade nova.

---

## A. Preparar uma máquina para rodar o app

Precisa ser feito em **pelo menos uma** máquina (de preferência a do notebook da apresentação).

1. **Flutter**: baixe o zip estável em https://docs.flutter.dev/get-started/install/windows/mobile, extraia numa pasta
   **sem acento e sem espaço** (ex.: `C:\src\flutter`) e coloque `C:\src\flutter\bin` no Path
   (menu Iniciar → "Editar as variáveis de ambiente para sua conta" → Path → Novo).
2. **Android Studio**: https://developer.android.com/studio. Na primeira abertura, deixe ele instalar o **Android SDK**.
   Em *More Actions → SDK Manager → SDK Tools*, marque **Android SDK Command-line Tools**.
3. Num terminal **novo**:
   ```powershell
   flutter doctor
   flutter doctor --android-licenses     # aceite tudo com "y"
   ```
   ✅ Pronto quando "Flutter" e "Android toolchain" aparecem com ✓ (o aviso do Visual Studio pode ser ignorado).
4. **Escolha onde o app vai rodar** (detalhes logo abaixo): **celular real (recomendado)** ou emulador.

### Celular real ou emulador?

| | Celular real (recomendado) | Emulador |
|---|---|---|
| O que é | O seu celular Android, ligado no PC pelo cabo USB | Um celular Android "de mentira" que roda numa janela do PC, criado pelo Android Studio |
| GPS | **De verdade**, com o erro real dentro e fora do prédio | **Não tem**: a localização é digitada à mão |
| Serve para a calibração do raio (tarefa D) e a demo? | **Sim** | **Não** |
| Peso no PC | Nenhum | 2 a 4 GB de memória a mais. Com Docker + Android Studio + emulador, um PC de 16 GB fica no limite |
| Quando usar | Sempre que possível | Só para ver se o app abre e navega, quando não houver celular Android por perto |

Em qualquer um dos dois, o **Android SDK** precisa estar instalado no PC (passo 2): é ele que gera o app e fala com o
aparelho. Usar celular real só dispensa **abrir** o emulador.

**iPhone não serve**: o app é só Android no MVP (iOS é da Versão 2). Quem tem iPhone usa o Android de alguém da equipe.

#### Usando o celular real (uma vez por celular)

1. *Configurações → Sobre o telefone* → toque **7 vezes** em **"Número da versão"** (ou "Número de compilação") até
   aparecer "Você agora é um desenvolvedor". Na Samsung fica em *Sobre o telefone → Informações do software*.
2. *Configurações → Sistema → Opções do desenvolvedor* → ative a **Depuração USB**.
3. Ligue o celular no PC com um **cabo de dados** (alguns cabos só carregam). No aviso "Permitir depuração USB?",
   marque **"Sempre permitir deste computador"** e toque em **Permitir**.
4. No PC: `flutter devices` precisa listar o seu celular.
5. O `flutter run` (tarefa B.3) compila, **instala** e abre o app. Depois disso o app fica instalado: dá para tirar o
   cabo e andar com o celular para testar dentro e fora do prédio (o celular só precisa continuar na mesma rede da API).

#### Usando o emulador (só se não houver celular Android)

1. No Android Studio: *More Actions → Virtual Device Manager → Create device* → escolha um Pixel → baixe a imagem
   sugerida → *Finish* → ▶ para ligar.
2. `flutter devices` deve listar o emulador.
3. Para "posicionar" o emulador na Sede: na barra lateral do emulador, *⋮ → Location*, digite a latitude e a longitude
   e clique em *Set location*.
4. No app, use a API em `http://10.0.2.2:PORTA/api` (no emulador, `10.0.2.2` é o próprio PC).
5. Se reclamar de aceleração: *Painel de Controle → Programas → Ativar ou desativar recursos do Windows →*
   **Plataforma do Hipervisor do Windows**, e reinicie o PC.

> **Atenção ao caminho do projeto.** Clone o repositório numa pasta **sem acento nem espaço**, por exemplo
> `C:\projetos\ponto-geo`. O Gradle do Android costuma falhar com caminhos como `C:\ponto eletrônico`.

## B. Rodar o app no celular e testar de ponta a ponta

### B.1 Subir o back-end e o web (no notebook)

```powershell
git clone https://github.com/Kaionunes00/ponto-geo.git C:\projetos\ponto-geo
cd C:\projetos\ponto-geo
Copy-Item .env.example .env          # troque as senhas no .env
docker compose up --build            # banco + dados de demonstração + API
```

Em outro terminal:
```powershell
cd C:\projetos\ponto-geo\web
npm install
npm run dev                          # http://localhost:5173 — entrar com rh@demo.com / demo1234
```

Se a porta 3000 ou 3306 já estiver ocupada, troque `API_PORT` / `DB_PORT_HOST` no `.env` (ver README).

### B.2 Deixar o celular enxergar a API

O celular e o notebook precisam estar **na mesma rede**. Wi-Fi da universidade costuma bloquear um aparelho de falar
com o outro: o mais garantido é ligar o **roteador (hotspot) do celular** e conectar o notebook nele.

1. Descubra o IP do notebook nessa rede: `ipconfig` → "Endereço IPv4" (ex.: `192.168.43.20`).
2. Libere a porta da API no Firewall do Windows (PowerShell **como administrador**; troque 3000 pela `API_PORT` do `.env`):
   ```powershell
   New-NetFirewallRule -DisplayName "Ponto Geo API" -Direction Inbound -Protocol TCP -LocalPort 3000 -Action Allow
   ```
3. **Teste pelo navegador do celular**: abra `http://IP-DO-NOTEBOOK:3000/api/health`.
   Tem que aparecer `{"status":"ok","db":"ok",...}`. Se não aparecer, o app também não vai conectar: resolva isso antes.

### B.3 Rodar o app

```powershell
cd C:\projetos\ponto-geo\mobile
flutter pub get
flutter run --dart-define=API_URL=http://IP-DO-NOTEBOOK:3000/api
```
No **emulador**, use `http://10.0.2.2:3000/api` (o `10.0.2.2` é o próprio PC).

### B.4 Teste de ponta a ponta (critério de "pronto" da Fase 3)

Entre no app com `bruno@demo.com` / `demo1234` (ele pode bater na Sede ou em casa).

| # | Passo | Esperado | OK? |
|---|---|---|---|
| 1 | Abrir o app e entrar | Pede permissão de localização uma vez; vai para a tela inicial | ☐ |
| 2 | **No web**, Locais → editar a **Sede** → colocar a coordenada de onde você está (ou clicar no mapa) | Salvo | ☐ |
| 3 | No app: "Registrar entrada" → "Confirmar" (2 toques) | **Comprovante** com o horário do servidor e o local | ☐ |
| 4 | **No web**, Locais → Sede → diminuir o raio para 10 m; bater de novo a uns 50 m dali | Tela de **recusa** com a distância e o raio | ☐ |
| 5 | App: abas **Histórico** e **Painel** | As 2 batidas aparecem (a recusada destacada) e as horas do dia | ☐ |
| 6 | **No web**, Registros → Atualizar | As 2 batidas aparecem, com distância e precisão | ☐ |
| 7 | Fechar e abrir o app | Entra direto, sem pedir senha | ☐ |
| 8 | **No web**, Funcionários → desativar o Bruno; mexer no app | O app volta ao login com "Seu acesso está desativado" | ☐ |

No fim, rode `docker compose run --rm migrate npm run db:reset` para voltar os dados de demonstração ao normal.
Anote qualquer problema na seção "Problemas comuns" abaixo ou abra uma *Issue* no GitHub.

### Problemas comuns

| Sintoma | Causa provável | Como resolver |
|---|---|---|
| `Unable to locate Android SDK` | Android Studio não instalado ou SDK em outro lugar | Tarefa A, passo 2; ou `flutter config --android-sdk CAMINHO` |
| Gradle falha falando de *non-ASCII characters* | Pasta do projeto com acento/espaço | Clonar em `C:\projetos\ponto-geo` |
| App: "Não foi possível conectar ao servidor" | IP errado, firewall, redes diferentes ou porta errada | Refaça B.2 e teste o `/api/health` no navegador do celular |
| Erro de *cleartext HTTP* | Build de release | Use `flutter run` (debug). O release só fala com HTTPS, de propósito |
| Login no app diz "acessa pelo módulo web" | Entrou com `rh@demo.com` | No app, use `ana@demo.com` ou `bruno@demo.com` |
| Batida recusada mesmo dentro do prédio | GPS impreciso dentro de prédio, ou coordenada da Sede errada | Conferir a coordenada (tarefa C) e aumentar o raio no web |
| GPS demora muito | Sinal fraco | Perto da janela ou ao ar livre |
| No emulador a localização é a do Google, nos EUA | Emulador não tem GPS real | No emulador: *⋮ → Location*, digite a coordenada da Sede e "Set location" |

## C. Coordenada real da Sede

1. No Google Maps, ache o **prédio da apresentação**, clique com o botão direito **no prédio** e clique nos números
   (ex.: `-3.69358, -40.35472`) para copiar.
2. No `.env` da máquina da demo: `SEDE_LAT=-3.69358` e `SEDE_LNG=-40.35472`.
3. `docker compose run --rm migrate npm run db:reset` para recriar os dados com a coordenada nova.
   (Ou, sem reset: no web, Locais → editar Sede.)

Hoje o seed usa uma coordenada **aproximada** do Campus do Mucambinho.

## D. Testes de sistema (com celular)

Roteiro completo e tabelas para preencher: [relatório de testes, seção 7](relatorio-testes.md#7-testes-de-sistema-com-celular-real-pendentes).

- **Calibrar o raio** (CT-S01 a S03): bater 5 vezes com raio de 50, 100 e 200 m, dentro e fora do prédio. É o
  **maior risco técnico do projeto**: o resultado define o raio padrão.
- **Tempo do registro** (CT-S04): cronometrar 10 batidas do toque em "Confirmar" até o comprovante. Meta: até 3 s.
- **Toques** (CT-S05): confirmar que bater o ponto leva 2 toques.
- **Ponta a ponta** (CT-S06): é o teste B.4 acima.

Tire prints (comprovante, recusa, tela de Registros no web) e salve em `docs/evidencias/`. Depois preencha as tabelas
do relatório e atualize o resumo da seção 2 de "Pendentes" para "Passou/Falhou".

## E. Ensaio e vídeo de reserva

Siga o [roteiro da demo](demo.md): checklist da véspera, roteiro de 5 minutos cronometrado e plano B.
**Grave o ensaio** (tela do celular + tela do web). Se a rede falhar na apresentação, passamos o vídeo.

## F. Nomes nos documentos

- [relatorio-testes.md](relatorio-testes.md): "Responsável pela execução" (topo do arquivo).
- [demo.md](demo.md): tabela "Papéis" (narrador, quem opera o web, quem opera o celular).

## G e H. GitHub

- **G — Todos:** aceite o convite que chegou por e-mail (ou em https://github.com/notifications).
- **H — Dono do repositório:** em *Settings → Branches → Add branch ruleset* (ou *Add rule*), para a branch `main`:
  marcar **Require a pull request before merging** com **1 aprovação**. Assim ninguém envia direto para a `main`,
  como o Plano de Projeto pede.

### Como trabalhar com Git a partir de agora

```powershell
git pull                                   # sempre antes de começar
git switch -c fix/descricao-curta          # uma branch por tarefa
# ... alterações ...
git add -A
git commit -m "fix: descrição do que mudou"
git push -u origin fix/descricao-curta     # depois abra o Pull Request no GitHub
```

- Mensagens de commit: `feat: …` (novidade), `fix: …` (correção), `docs: …` (documentação), `test: …` (testes).
- **Nunca** envie o arquivo `.env` (ele já está no `.gitignore`).
- **PRs do Dependabot** (atualização de bibliotecas): até a entrega, aceite só os de **segurança**, e só depois de rodar
  os testes. O resto fica para depois de 04/12.

## I. (Opcional) Testes automáticos no GitHub

Um *workflow* do GitHub Actions que, a cada Pull Request, roda os 173 testes do back-end, o build do web e o
`flutter analyze`. Ajuda a revisar PRs sem precisar rodar tudo na própria máquina. Não é obrigatório para a entrega.

---

## Para quem usa o Claude Code

O repositório traz três ajudantes prontos em `.claude/` (aparecem ao abrir o Claude Code na pasta do projeto):

| Como chamar | O que faz | Quando |
|---|---|---|
| `/verificar` | Roda todos os testes (back-end, web, app) e diz se pode entrar | Antes de cada commit/PR |
| "use o revisor-regras na minha branch" | Revisa a mudança contra as regras do projeto e aponta o que bloqueia | Antes de abrir ou aprovar um PR |
| "use o analista-testes com estas medições: …" | Calcula médias e o raio recomendado e preenche o relatório de testes | Tarefa D (testes com celular) |

Quem não usa o Claude Code faz o mesmo à mão: os comandos estão na seção abaixo e as regras no [CLAUDE.md](../CLAUDE.md).

## Antes de mexer no código

- Leia o [CLAUDE.md](../CLAUDE.md): comandos, regras que **não podem ser quebradas** e convenções.
- Fonte da verdade dos requisitos: [CONTEXTO.md](CONTEXTO.md). Decisões já tomadas: [decisoes.md](decisoes.md).
- Rode os testes antes de abrir um PR:
  ```powershell
  docker compose --profile test run --rm test      # back-end (173 testes)
  cd web; npm run build                            # web
  cd mobile; flutter analyze; flutter test         # app
  ```

## Contas de demonstração (senha `demo1234`)

| E-mail | Perfil | Onde entra |
|---|---|---|
| `rh@demo.com` | Gestor/RH | Só no web |
| `ana@demo.com` | Funcionária (só Sede) | Só no app |
| `bruno@demo.com` | Funcionário (Sede + Casa) | Só no app |
