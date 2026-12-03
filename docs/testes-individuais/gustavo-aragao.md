# Testes unitários — Gustavo Paiva Aragão

| | |
|---|---|
| **Membro** | Gustavo Paiva Aragão (Dev Flutter e Testador) |
| **Projeto** | Sistema de Ponto por Geolocalização (PontoFlex) — Engenharia de Software, UFC Sobral, 2026.2 |
| **Módulo escolhido** | Modelos e formatação do app |
| **Arquivos testados** | `mobile/lib/models/models.dart`<br>`mobile/lib/utils/formatters.dart` |
| **Ferramenta** | flutter_test (Dart) |
| **Arquivo dos testes** | [`mobile/test/individuais/gustavo_aragao_test.dart`](../../mobile/test/individuais/gustavo_aragao_test.dart) |
| **Quantidade** | **14 testes unitários** — todos passando |

## Por que este módulo
Transforma o JSON da API no que a tela mostra: tipos de marcação e de local, dados do usuário, comprovante, horas, datas e distâncias em português (RF012, RF013, RF014).

## Os testes
| Nº | O que o teste verifica |
|---|---|
| 1 | cada tipo de marcação da API vira o tipo certo no app |
| 2 | tipo desconhecido vira ENTRADA, sem travar o app |
| 3 | os rótulos mostrados na tela estão em português |
| 4 | tipos de local: UNIDADE, HOME_OFFICE e padrão SEDE |
| 5 | iniciais do avatar: primeiro e último nome; nome único; vazio |
| 6 | LocalAutorizado aceita latitude e longitude inteiras no JSON |
| 7 | copyWith troca só a posição e mantém o resto do local |
| 8 | registro sem local e sem distância no JSON fica com nulos |
| 9 | o resultado da batida repete a situação do registro |
| 10 | hora com dois dígitos, com e sem segundos |
| 11 | datas por extenso, curta e mês/ano |
| 12 | duração em horas e minutos, inclusive negativa |
| 13 | distância em metros até 999 m e em km com vírgula depois |
| 14 | mesmoDia ignora a hora; inicioDoDia zera a hora |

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
flutter test --reporter expanded test/individuais/gustavo_aragao_test.dart
```

### 4. Resultado esperado
A última linha é **`All tests passed!`**.

### Rodar todos os testes do app
```powershell
flutter test
```

## Resultado da execução
```text
+0: Gustavo — tipos vindos da API 1. cada tipo de marcação da API vira o tipo certo no app
+1: Gustavo — tipos vindos da API 2. tipo desconhecido vira ENTRADA, sem travar o app
+2: Gustavo — tipos vindos da API 3. os rótulos mostrados na tela estão em português
+3: Gustavo — tipos vindos da API 4. tipos de local: UNIDADE, HOME_OFFICE e padrão SEDE
+4: Gustavo — modelos 5. iniciais do avatar: primeiro e último nome; nome único; vazio
+5: Gustavo — modelos 6. LocalAutorizado aceita latitude e longitude inteiras no JSON
+6: Gustavo — modelos 7. copyWith troca só a posição e mantém o resto do local
+7: Gustavo — modelos 8. registro sem local e sem distância no JSON fica com nulos
+8: Gustavo — modelos 9. o resultado da batida repete a situação do registro
+9: Gustavo — formatação em português (Fmt) 10. hora com dois dígitos, com e sem segundos
+10: Gustavo — formatação em português (Fmt) 11. datas por extenso, curta e mês/ano
+11: Gustavo — formatação em português (Fmt) 12. duração em horas e minutos, inclusive negativa
+12: Gustavo — formatação em português (Fmt) 13. distância em metros até 999 m e em km com vírgula depois
+13: Gustavo — formatação em português (Fmt) 14. mesmoDia ignora a hora; inicioDoDia zera a hora
+14: All tests passed!
```

## Código dos testes
Arquivo `mobile/test/individuais/gustavo_aragao_test.dart`:

```dart
// Testes unitários — Gustavo Paiva Aragão
// Módulo: modelos e formatação do app
//   mobile/lib/models/models.dart     (leitura do JSON da API, tipos e usuário)
//   mobile/lib/utils/formatters.dart  (datas, horas, durações e distâncias em português)
// Ferramenta: flutter_test
//
// Esses módulos transformam a resposta da API no que a tela mostra: o comprovante
// (RF012), o histórico (RF013) e o painel de horas (RF014).
import 'package:flutter_test/flutter_test.dart';
import 'package:ponto_geo_app/models/models.dart';
import 'package:ponto_geo_app/utils/formatters.dart';

void main() {
  group('Gustavo — tipos vindos da API', () {
    test('1. cada tipo de marcação da API vira o tipo certo no app', () {
      expect(TipoMarcacaoX.fromApi('ENTRADA'), TipoMarcacao.entrada);
      expect(TipoMarcacaoX.fromApi('INICIO_INTERVALO'), TipoMarcacao.inicioIntervalo);
      expect(TipoMarcacaoX.fromApi('FIM_INTERVALO'), TipoMarcacao.fimIntervalo);
      expect(TipoMarcacaoX.fromApi('SAIDA'), TipoMarcacao.saida);
    });

    test('2. tipo desconhecido vira ENTRADA, sem travar o app', () {
      expect(TipoMarcacaoX.fromApi('ALMOCO'), TipoMarcacao.entrada);
    });

    test('3. os rótulos mostrados na tela estão em português', () {
      expect(TipoMarcacao.inicioIntervalo.label, 'Início do intervalo');
      expect(TipoMarcacao.fimIntervalo.labelCurto, 'Volta');
    });

    test('4. tipos de local: UNIDADE, HOME_OFFICE e padrão SEDE', () {
      expect(TipoLocalX.fromApi('UNIDADE'), TipoLocal.unidade);
      expect(TipoLocalX.fromApi('HOME_OFFICE'), TipoLocal.homeOffice);
      expect(TipoLocalX.fromApi('QUALQUER'), TipoLocal.sede);
      expect(TipoLocal.homeOffice.label, 'Home office');
    });
  });

  group('Gustavo — modelos', () {
    test('5. iniciais do avatar: primeiro e último nome; nome único; vazio', () {
      Usuario u(String nome) => Usuario(id: 1, nome: nome, email: 'x@x.com', empresa: 'E', cargo: 'C');
      expect(u('Ana Clara Sousa').iniciais, 'AS');
      expect(u('bruno').iniciais, 'B');
      expect(u('   ').iniciais, '');
      expect(u('Ana Clara Sousa').primeiroNome, 'Ana');
    });

    test('6. LocalAutorizado aceita latitude e longitude inteiras no JSON', () {
      final l = LocalAutorizado.fromJson({
        'id': 1,
        'nome': 'Sede',
        'tipo': 'SEDE',
        'endereco': null,
        'latitude': -3,
        'longitude': -40,
        'raio_metros': 100.0,
      });
      expect(l.latitude, -3.0);
      expect(l.raioMetros, 100);
      expect(l.endereco, '');
    });

    test('7. copyWith troca só a posição e mantém o resto do local', () {
      const l = LocalAutorizado(
          id: 2, nome: 'Casa', tipo: TipoLocal.homeOffice, endereco: 'Rua A', latitude: 1, longitude: 2, raioMetros: 80);
      final c = l.copyWith(latitude: 5);
      expect([c.id, c.nome, c.latitude, c.longitude, c.raioMetros], [2, 'Casa', 5.0, 2.0, 80]);
    });

    test('8. registro sem local e sem distância no JSON fica com nulos', () {
      final r = RegistroPonto.fromJson({
        'id': 9,
        'tipo': 'SAIDA',
        'data_hora_servidor': '2026-11-25T17:00:00-03:00',
        'situacao': 'ACEITO',
      });
      expect(r.localNome, isNull);
      expect(r.distanciaMetros, isNull);
      expect(r.aceito, isTrue);
    });

    test('9. o resultado da batida repete a situação do registro', () {
      final reg = RegistroPonto(id: 1, tipo: TipoMarcacao.entrada, dataHora: DateTime(2026), aceito: false);
      expect(ResultadoRegistro(registro: reg, raioMetros: 100, distanciaMetros: 450).aceito, isFalse);
    });
  });

  group('Gustavo — formatação em português (Fmt)', () {
    final quarta = DateTime(2026, 11, 25, 8, 2, 7);

    test('10. hora com dois dígitos, com e sem segundos', () {
      expect(Fmt.hora(quarta), '08:02');
      expect(Fmt.horaSeg(quarta), '08:02:07');
    });

    test('11. datas por extenso, curta e mês/ano', () {
      expect(Fmt.dataLonga(quarta), 'Quarta-feira, 25 de novembro de 2026');
      expect(Fmt.dataCurta(quarta), 'Qua, 25 Nov');
      expect(Fmt.mesAno(quarta), 'Novembro 2026');
    });

    test('12. duração em horas e minutos, inclusive negativa', () {
      expect(Fmt.duracao(const Duration(hours: 9, minutes: 43)), '9h 43m');
      expect(Fmt.duracao(const Duration(minutes: -65)), '-1h 05m');
    });

    test('13. distância em metros até 999 m e em km com vírgula depois', () {
      expect(Fmt.distancia(42.4), '42 m');
      expect(Fmt.distancia(1300), '1,3 km');
    });

    test('14. mesmoDia ignora a hora; inicioDoDia zera a hora', () {
      expect(Fmt.mesmoDia(DateTime(2026, 11, 25, 1), DateTime(2026, 11, 25, 23)), isTrue);
      expect(Fmt.inicioDoDia(quarta), DateTime(2026, 11, 25));
    });
  });
}
```
