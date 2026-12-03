# Testes unitários — Guilherme Agapito Lima

| | |
|---|---|
| **Membro** | Guilherme Agapito Lima (Líder técnico Mobile) |
| **Projeto** | Sistema de Ponto por Geolocalização (PontoFlex) — Engenharia de Software, UFC Sobral, 2026.2 |
| **Módulo escolhido** | Regras de jornada do app |
| **Arquivos testados** | `mobile/lib/services/jornada.dart` |
| **Ferramenta** | flutter_test (Dart) |
| **Arquivo dos testes** | [`mobile/test/individuais/guilherme_lima_test.dart`](../../mobile/test/individuais/guilherme_lima_test.dart) |
| **Quantidade** | **13 testes unitários** — todos passando |

## Por que este módulo
No app, calcula as horas do dia, sugere o próximo tipo de marcação (entrada, intervalo, saída) e diz se a sequência do dia está completa (RF009, RF014).

## Os testes
| Nº | O que o teste verifica |
|---|---|
| 1 | dia sem batidas tem zero horas |
| 2 | sem intervalo: 09:00 às 15:30 dá 6h30 |
| 3 | o intervalo é descontado (08–12 e 13–17 = 8h) |
| 4 | batidas recusadas não contam horas |
| 5 | a ordem da lista não importa (o app ordena pelo horário) |
| 6 | dia em andamento conta até agora |
| 7 | período aberto de outro dia não soma até agora |
| 8 | a sequência sugerida segue o dia e recomeça depois da saída |
| 9 | usa a última batida ACEITA, mesmo com a lista fora de ordem |
| 10 | ENTRADA e SAÍDA, sem intervalo, é uma sequência completa |
| 11 | terminar no fim do intervalo (sem saída) está incompleto |
| 12 | intervalo aberto antes da saída está incompleto |
| 13 | só batidas recusadas não formam sequência |

Cada teste segue o padrão **preparar → executar → verificar**: monta os dados de entrada, chama a função do módulo e confere o resultado com `expect`. Nenhum deles depende de banco de dados, rede ou celular.

## Como rodar
### Pré-requisitos
- **Git**
- **Flutter 3.24 ou mais novo** (`flutter --version`). **Não** precisa de Android Studio, emulador nem celular: são testes unitários.

### 1. Baixar o projeto
```powershell
git clone https://github.com/Kaionunes00/ponto-geo.git
cd ponto-geo\mobile
```

### 2. Baixar as dependências do app
```powershell
flutter pub get
```

### 3. Rodar os testes
```powershell
flutter test --reporter expanded test/individuais/guilherme_lima_test.dart
```

### 4. Resultado esperado
A última linha é **`All tests passed!`**.

### Rodar todos os testes do app
```powershell
flutter test
```

## Resultado da execução
```text
+0: Guilherme — horasDoDia 1. dia sem batidas tem zero horas
+1: Guilherme — horasDoDia 2. sem intervalo: 09:00 às 15:30 dá 6h30
+2: Guilherme — horasDoDia 3. o intervalo é descontado (08–12 e 13–17 = 8h)
+3: Guilherme — horasDoDia 4. batidas recusadas não contam horas
+4: Guilherme — horasDoDia 5. a ordem da lista não importa (o app ordena pelo horário)
+5: Guilherme — horasDoDia 6. dia em andamento conta até agora
+6: Guilherme — horasDoDia 7. período aberto de outro dia não soma até agora
+7: Guilherme — proximoTipo (RF009) 8. a sequência sugerida segue o dia e recomeça depois da saída
+8: Guilherme — proximoTipo (RF009) 9. usa a última batida ACEITA, mesmo com a lista fora de ordem
+9: Guilherme — sequenciaCompleta 10. ENTRADA e SAÍDA, sem intervalo, é uma sequência completa
+10: Guilherme — sequenciaCompleta 11. terminar no fim do intervalo (sem saída) está incompleto
+11: Guilherme — sequenciaCompleta 12. intervalo aberto antes da saída está incompleto
+12: Guilherme — sequenciaCompleta 13. só batidas recusadas não formam sequência
+13: All tests passed!
```

## Código dos testes
Arquivo `mobile/test/individuais/guilherme_lima_test.dart`:

```dart
// Testes unitários — Guilherme Agapito Lima
// Módulo: regras de jornada do app (mobile/lib/services/jornada.dart)
// Ferramenta: flutter_test
//
// A classe Jornada calcula, no app, as horas do dia, o próximo tipo de marcação sugerido
// (RF009) e se a sequência do dia está completa. Ela alimenta a tela inicial, o histórico
// e o modo demonstração.
import 'package:flutter_test/flutter_test.dart';
import 'package:ponto_geo_app/models/models.dart';
import 'package:ponto_geo_app/services/jornada.dart';

RegistroPonto batida(int h, int m, TipoMarcacao tipo, {bool aceito = true, int dia = 24}) => RegistroPonto(
      id: dia * 10000 + h * 100 + m,
      tipo: tipo,
      dataHora: DateTime(2026, 11, dia, h, m),
      aceito: aceito,
    );

void main() {
  group('Guilherme — horasDoDia', () {
    test('1. dia sem batidas tem zero horas', () {
      expect(Jornada.horasDoDia([]), Duration.zero);
    });

    test('2. sem intervalo: 09:00 às 15:30 dá 6h30', () {
      final dia = [batida(9, 0, TipoMarcacao.entrada), batida(15, 30, TipoMarcacao.saida)];
      expect(Jornada.horasDoDia(dia), const Duration(hours: 6, minutes: 30));
    });

    test('3. o intervalo é descontado (08–12 e 13–17 = 8h)', () {
      final dia = [
        batida(8, 0, TipoMarcacao.entrada),
        batida(12, 0, TipoMarcacao.inicioIntervalo),
        batida(13, 0, TipoMarcacao.fimIntervalo),
        batida(17, 0, TipoMarcacao.saida),
      ];
      expect(Jornada.horasDoDia(dia), const Duration(hours: 8));
    });

    test('4. batidas recusadas não contam horas', () {
      final dia = [
        batida(7, 0, TipoMarcacao.entrada, aceito: false),
        batida(8, 0, TipoMarcacao.entrada),
        batida(12, 0, TipoMarcacao.saida),
      ];
      expect(Jornada.horasDoDia(dia), const Duration(hours: 4));
    });

    test('5. a ordem da lista não importa (o app ordena pelo horário)', () {
      final dia = [batida(17, 0, TipoMarcacao.saida), batida(8, 0, TipoMarcacao.entrada)];
      expect(Jornada.horasDoDia(dia), const Duration(hours: 9));
    });

    test('6. dia em andamento conta até agora', () {
      final dia = [batida(8, 0, TipoMarcacao.entrada)];
      expect(Jornada.horasDoDia(dia, agora: DateTime(2026, 11, 24, 10, 45)), const Duration(hours: 2, minutes: 45));
    });

    test('7. período aberto de outro dia não soma até agora', () {
      final ontem = [batida(8, 0, TipoMarcacao.entrada, dia: 23)];
      expect(Jornada.horasDoDia(ontem, agora: DateTime(2026, 11, 24, 10, 0)), Duration.zero);
    });
  });

  group('Guilherme — proximoTipo (RF009)', () {
    test('8. a sequência sugerida segue o dia e recomeça depois da saída', () {
      expect(Jornada.proximoTipo([]), TipoMarcacao.entrada);
      expect(Jornada.proximoTipo([batida(8, 0, TipoMarcacao.entrada)]), TipoMarcacao.inicioIntervalo);
      expect(Jornada.proximoTipo([batida(13, 0, TipoMarcacao.fimIntervalo)]), TipoMarcacao.saida);
      expect(Jornada.proximoTipo([batida(17, 0, TipoMarcacao.saida)]), TipoMarcacao.entrada);
    });

    test('9. usa a última batida ACEITA, mesmo com a lista fora de ordem', () {
      final dia = [
        batida(12, 0, TipoMarcacao.inicioIntervalo),
        batida(8, 0, TipoMarcacao.entrada),
        batida(12, 30, TipoMarcacao.fimIntervalo, aceito: false),
      ];
      expect(Jornada.proximoTipo(dia), TipoMarcacao.fimIntervalo);
    });
  });

  group('Guilherme — sequenciaCompleta', () {
    test('10. ENTRADA e SAÍDA, sem intervalo, é uma sequência completa', () {
      expect(Jornada.sequenciaCompleta([batida(8, 0, TipoMarcacao.entrada), batida(14, 0, TipoMarcacao.saida)]), isTrue);
    });

    test('11. terminar no fim do intervalo (sem saída) está incompleto', () {
      final dia = [
        batida(8, 0, TipoMarcacao.entrada),
        batida(12, 0, TipoMarcacao.inicioIntervalo),
        batida(13, 0, TipoMarcacao.fimIntervalo),
      ];
      expect(Jornada.sequenciaCompleta(dia), isFalse);
    });

    test('12. intervalo aberto antes da saída está incompleto', () {
      final dia = [
        batida(8, 0, TipoMarcacao.entrada),
        batida(12, 0, TipoMarcacao.inicioIntervalo),
        batida(17, 0, TipoMarcacao.saida),
      ];
      expect(Jornada.sequenciaCompleta(dia), isFalse);
    });

    test('13. só batidas recusadas não formam sequência', () {
      final dia = [
        batida(8, 0, TipoMarcacao.entrada, aceito: false),
        batida(17, 0, TipoMarcacao.saida, aceito: false),
      ];
      expect(Jornada.sequenciaCompleta(dia), isFalse);
    });
  });
}
```
