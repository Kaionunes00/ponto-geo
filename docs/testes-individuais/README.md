# Testes unitários individuais

Atividade: cada membro escolhe um módulo da aplicação e escreve **ao menos 10 testes unitários** com uma ferramenta de
testes automatizados, entregando o código e o passo a passo para rodar. As listas de cada membro devem diferir em pelo
menos 5 testes.

**Cada membro testou um módulo diferente**, então as seis listas não têm nenhum teste em comum. São **81 testes**
no total, todos passando.

| Membro | Módulo | Ferramenta | Testes | Entrega |
|---|---|---|---|---|
| Luis Felipe Pereira Furtado | Validação da localização | Jest 30 (JavaScript) | 13 | [luis-felipe-furtado.md](luis-felipe-furtado.md) |
| Kaio Vieira Nunes | Cálculo de jornada | Jest 30 (JavaScript) | 13 | [kaio-nunes.md](kaio-nunes.md) |
| Gerard Tércio Linhares de Sousa | Autenticação e autorização | Jest 30 (JavaScript) | 14 | [gerard-sousa.md](gerard-sousa.md) |
| Vitória Emilly Santos Melo | Utilitários de datas, validação de entrada e erros | Jest 30 (JavaScript) | 14 | [vitoria-melo.md](vitoria-melo.md) |
| Guilherme Agapito Lima | Regras de jornada do app | flutter_test (Dart) | 13 | [guilherme-lima.md](guilherme-lima.md) |
| Gustavo Paiva Aragão | Modelos e formatação do app | flutter_test (Dart) | 14 | [gustavo-aragao.md](gustavo-aragao.md) |

## Rodar todos de uma vez
Back-end (Docker ligado, na raiz do repositório):
```powershell
docker compose --profile test run --rm test npm test -- tests/individuais
```
App (Flutter instalado, na pasta `mobile`):
```powershell
flutter test test/individuais
```

Cada documento traz o módulo escolhido, a lista dos testes, o passo a passo, a saída da execução e o código completo.
