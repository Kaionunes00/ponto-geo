# Roteiro da demonstração (5 minutos) — 02/12/2026

Mostrar o fluxo principal: **cadastrar local → vincular funcionário → bater ponto → ver no web**,
com uma recusa e um aceite, para deixar claro que **quem decide é o servidor, pela localização**.

## Papéis

| Papel | Quem | O que faz |
|---|---|---|
| Narrador | _a definir_ | Conduz a fala e o tempo |
| Web (notebook no projetor) | _a definir_ | Opera o módulo Gestor/RH |
| Celular | _a definir_ | Opera o app; espelha a tela no projetor se possível |

## Véspera (01/12)

- [ ] **Coordenada da Sede = sala da apresentação.** No Google Maps, clique com o botão direito no prédio → copie as
      coordenadas → coloque em `SEDE_LAT` e `SEDE_LNG` no `.env`. Raio: o calibrado no teste CT-S01–S03 (padrão 100 m).
- [ ] **Rede:** celular e notebook na mesma rede. Wi-Fi de campus costuma isolar aparelhos; o mais seguro é o notebook
      no **roteador do celular** (hotspot) ou um roteador próprio.
- [ ] Descobrir o IP do notebook nessa rede (`ipconfig` → Endereço IPv4) e liberar a porta da API no Firewall do Windows.
- [ ] Gerar o app apontando para esse IP: `flutter run --dart-define=API_URL=http://IP:PORTA/api`
      (ou `flutter build apk` com o mesmo `--dart-define` e instalar o APK).
- [ ] **Ensaio completo** seguindo este roteiro, cronometrado.
- [ ] **Gravar um vídeo de reserva** do ensaio (celular + web), para o caso de a rede falhar na hora.

## Manhã da apresentação (30 min antes)

```bash
docker compose up -d
docker compose run --rm migrate npm run db:reset   # dados de demo com datas atuais
cd web && npm run dev
```

- [ ] `http://localhost:5173` aberto, logado como `rh@demo.com` (senha `demo1234`), zoom do navegador em 110–125%.
- [ ] Abas abertas: **Registros**, **Funcionários**, **Locais autorizados**, **Jornadas**.
- [ ] No celular: app aberto na tela de login, localização ligada, bateria carregada.
- [ ] Uma batida de teste no celular para conferir rede e GPS; depois `db:reset` de novo.

## Roteiro

| Tempo | Quem | Ação | O que dizer |
|---|---|---|---|
| 0:00–0:30 | Narrador | — | "Ponto tradicional pressupõe um relógio na parede. Com várias unidades e home office, a empresa não consegue comprovar **onde** o ponto foi batido. No nosso sistema, o celular manda a coordenada e o **servidor** só aceita se o funcionário estiver no raio de um local autorizado." |
| 0:30–1:00 | Web | **Locais autorizados** → abrir a **Sede** (mapa com o círculo) e fechar | "Cada local tem coordenada e raio. A Sede é esta sala, com raio de X metros. O Bruno também tem a casa dele cadastrada: home office." |
| 1:00–1:40 | Web | **Funcionários → Novo funcionário**: `Visitante Demo`, `visitante@demo.com`, matrícula `V001`, cargo `Visitante`, senha `demo1234`, vincular **só a "Casa – Bruno"** → Cadastrar | "O RH cria o acesso e diz onde a pessoa pode bater o ponto. Vou vincular de propósito a um local longe daqui." |
| 1:40–2:20 | Celular | Entrar com `visitante@demo.com` → permitir localização → **Registrar entrada** → **Confirmar** | "Dois toques. O app só lê o GPS agora, na hora da batida: nada em segundo plano." → tela de **recusa** com a distância. "Recusado: a tela mostra a minha distância até o único local permitido (cerca de 1,4 km) e o raio dele." |
| 2:20–2:40 | Web | **Registros → Atualizar** | "A recusa **também é gravada**, com coordenada, precisão e distância. Serve de auditoria." |
| 2:40–3:10 | Web | **Funcionários → Editar** o Visitante → marcar **Sede** → Salvar | "Agora autorizo esta sala." |
| 3:10–3:40 | Celular | **Tentar novamente** → Confirmar → **comprovante** | "Aceito. O horário é o do **servidor**, não o do celular: mudar o relógio do aparelho não adianta." |
| 3:40–4:20 | Web | **Registros → Atualizar** (aceita aparece); **Jornadas → Só pendências → Ver dias** da Ana | "O RH vê horas, extras, faltas e inconsistências. A Ana tem uma falta no dia 19 e um dia sem saída, que aparece como incompleto." |
| 4:20–5:00 | Narrador | — | "Garantias: validação só no servidor, horário do servidor, registro de ponto que nem o banco deixa alterar ou apagar, senha com bcrypt e token com validade. São 173 testes automatizados. Próxima versão: foto na batida, contra GPS falso." |

## Se algo der errado

| Problema | Saída rápida |
|---|---|
| Celular não conecta na API | Conferir o IP e o firewall; se não resolver em 30 s, **passar o vídeo de reserva** |
| Batida dentro da sala sai recusada (GPS ruim dentro do prédio) | No web, **Locais → Editar Sede → raio 200 m** → tentar de novo. Vira demonstração de que o raio é configurável (RNF009) |
| GPS demora (mais de 15 s) | Chegar perto da janela; ou usar o vídeo |
| Web fora do ar | `docker compose up -d` e `npm run dev` de novo; os dados ficam no banco |
| Esqueceu o reset e os dados estão velhos | `docker compose run --rm migrate npm run db:reset` (5 s) e entrar de novo no web |

## Perguntas prováveis

- **"E se o funcionário usar GPS falso?"** — Risco conhecido e aceito no MVP (CONTEXTO §16). A precisão e a coordenada
  ficam gravadas para auditoria; a mitigação real é a foto na Versão 2.
- **"Por que guardar a batida recusada?"** — Auditoria (RF012): o RH vê tentativas fora da área e a distância.
- **"O gestor pode corrigir um ponto?"** — Não. Registro de ponto é imutável (RNF003): o usuário do banco da aplicação
  nem tem permissão de UPDATE/DELETE nessa tabela. Ajuste com justificativa é da Versão 2.
- **"E quem trabalha em casa?"** — Pode ter vários locais vinculados, cada um com o seu raio (ex.: Sede + Casa).
- **"Como calcula a distância?"** — Fórmula de Haversine no servidor, contra cada local vinculado; aceita se estiver
  dentro do raio de ao menos um.
