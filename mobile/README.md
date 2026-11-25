# PontoFlex — App do Funcionário (Flutter)

Front-end do **Sistema de Ponto por Geolocalização**, recriado em Flutter a partir do design do Figma Make (`Ponto eletrônico mobile`): mesmas cores, fontes (Outfit + Inter), cartões, botões e barra inferior. As telas foram ajustadas às regras da Especificação de Requisitos.

## Como rodar

Requisitos: **Flutter 3.24 ou superior** e Android Studio (ou um celular Android com depuração USB).

```bash
# 1. Gere a estrutura nativa do projeto (pastas android/, ios/ etc.)
flutter create --project-name ponto_geo_app --platforms android .

# 2. Baixe as dependências
flutter pub get

# 3. Rode no emulador ou no celular
flutter run
```

> O passo 1 é rodado **dentro desta pasta**. Ele cria só o que falta e não apaga a `lib/` nem o `pubspec.yaml`. Se ele sobrescrever `lib/main.dart` ou `test/widget_test.dart`, restaure o `main.dart` desta pasta e apague o teste padrão.

### Permissão de localização no Android
Depois do `flutter create`, abra `android/app/src/main/AndroidManifest.xml` e adicione, **antes** da tag `<application>`:

```xml
<uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />
<uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION" />
<uses-permission android:name="android.permission.INTERNET" />
```

Não adicione `ACCESS_BACKGROUND_LOCATION`: o app lê a localização **só no momento da batida** (RNF005).

Para chamar a API local por `http://` (sem HTTPS) durante o desenvolvimento, adicione `android:usesCleartextTraffic="true"` na tag `<application>`. Remova antes de ir para produção.

## Modo demonstração x API real

Em `lib/app_config.dart`:

- `usarMock = true` (padrão): o app funciona **sem back-end**, com dados de exemplo. Login com qualquer e-mail e senha de 4+ caracteres. Um e-mail começando com `rh@` mostra o bloqueio de perfil (o Gestor/RH usa o módulo web). Na primeira batida, se você estiver longe dos locais de exemplo, a "Sede" é colocada onde você está — assim a demonstração funciona em qualquer lugar.
- `usarMock = false`: usa a API Node.js em `apiBaseUrl`. No emulador, o PC é `10.0.2.2`; no celular físico, use o IP do PC na mesma rede.

## Telas

| Tela | Arquivo | Requisitos |
|---|---|---|
| Login | `screens/login_screen.dart` | RF001 · UC01 |
| Permissão de localização + aviso de privacidade | `screens/location_permission_screen.dart` | RF007 · RNF005 · (RF023) |
| Início: relógio, status, tipo de marcação sugerido, resumo do dia | `screens/home_screen.dart` | RF009 · RF014 · RNF008 |
| Confirmação (lê o GPS e envia ao servidor) | `screens/confirm_screen.dart` | RF007 · RF008 · UC05 |
| Comprovante / Recusa com distância | `screens/result_screen.dart` | RF011 · RF012 |
| Histórico por período | `screens/history_screen.dart` | RF013 · UC07 |
| Meu painel: horas, extras, faltas | `screens/dashboard_screen.dart` | RF014 · RF015 · UC08 |
| Meus locais (mapa com raio e distância) | `screens/locations_screen.dart` | informativo |

Registrar o ponto leva **2 toques**: "Registrar ..." e "Confirmar" (RNF008).

## O que mudou em relação ao Figma (para seguir a Especificação)

- **4 tipos de marcação** (entrada, início e fim do intervalo, saída) com sugestão automática, em vez de só entrada/saída.
- **Tela de recusa** com a distância até o local mais próximo e o raio permitido.
- **Sem login com Google/Apple, sem "Criar conta" e sem código de convite**: quem cria o acesso é o Gestor/RH (UC03).
- **Telas de empresa** ("Cadastrar empresa", "Equipe", convite) ficaram de fora do app: são do Gestor/RH, no módulo web.
- **"Avisos" (notificações)** saiu da barra (não faz parte do MVP) e entrou **"Painel"**.
- O texto **"Funciona em segundo plano"** foi trocado: o app não rastreia o funcionário (RNF005).
- O horário mostrado no comprovante é o **do servidor** (RNF002), e o app nunca envia o horário.

## Estrutura

```
lib/
├── main.dart
├── app_config.dart            # mock x API real, URL da API
├── theme/app_theme.dart       # cores e fontes do Figma
├── models/models.dart         # Usuario, LocalAutorizado, RegistroPonto, PainelHoras...
├── utils/formatters.dart      # datas em pt-BR, durações, Haversine
├── services/
│   ├── api_service.dart       # contrato com o back-end
│   ├── http_api_service.dart  # API real (rotas do CONTEXTO, seção 12)
│   ├── mock_api_service.dart  # dados de demonstração
│   ├── jornada.dart           # regras de horas, sequência e próximo tipo
│   └── location_service.dart  # GPS (geolocator)
├── widgets/common.dart        # botões, inputs, cards, avatar, estados vazio/erro
└── screens/                   # telas listadas acima
```

## Contrato esperado da API (para o back-end)

- `POST /api/auth/login` `{email, senha, canal: "app"}` → `{token, usuario: {id, nome, email, empresa, cargo}}`
- `GET /api/ponto/proximo-tipo` → `{tipo}`
- `POST /api/ponto` `{tipo, latitude, longitude, precisao_metros}` → `{id, tipo, data_hora_servidor, situacao, local_nome, distancia_metros, raio_metros}` (recusa = `situacao: "RECUSADO"`, status 201)
- `GET /api/ponto/historico?inicio=YYYY-MM-DD&fim=YYYY-MM-DD` → lista de registros
- `GET /api/ponto/painel?mes=YYYY-MM` → `{hoje_min, semana_min, mes_min, extras_mes_min, faltas_mes, inconsistencias_mes, carga_diaria_min, dias: [{data, trabalhado_min, extra_min, status, recusadas}]}`
- `GET /api/ponto/locais` → locais vinculados ao funcionário

Erros: `{erro, mensagem}`; 401 volta para o login.

## Próximos passos
- Guardar o token com `flutter_secure_storage` (hoje fica só em memória).
- Ligar `usarMock = false` quando a API estiver no ar.
- Testes de widget para a confirmação e a recusa.
