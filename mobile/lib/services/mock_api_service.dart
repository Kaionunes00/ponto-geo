import 'dart:math' as math;

import '../models/models.dart';
import '../utils/formatters.dart';
import 'api_service.dart';
import 'jornada.dart';

/// Implementação de demonstração: funciona sem back-end.
/// Imita as regras do servidor (validação por raio, horário do servidor,
/// gravação de batidas recusadas) para o app poder ser apresentado e testado.
///
/// Modo demo: se o celular estiver a mais de 5 km de todos os locais,
/// a "Sede" é movida para a posição atual na primeira batida — assim a
/// demonstração funciona em qualquer lugar.
class MockApiService implements ApiService {
  MockApiService() {
    _gerarHistorico();
  }

  static const _carga = Duration(hours: 8);
  final _rand = math.Random(7);
  final List<RegistroPonto> _registros = [];
  int _proximoId = 1;
  Usuario? _usuario;
  bool _calibrado = false;

  List<LocalAutorizado> _locais = const [
    LocalAutorizado(
      id: 1,
      nome: 'Sede',
      tipo: TipoLocal.sede,
      endereco: 'Campus da UFC — Sobral, CE',
      latitude: -3.6880,
      longitude: -40.3497,
      raioMetros: 100,
    ),
    LocalAutorizado(
      id: 2,
      nome: 'Casa — Lucas',
      tipo: TipoLocal.homeOffice,
      endereco: 'Endereço visível só para o RH',
      latitude: -3.6950,
      longitude: -40.3550,
      raioMetros: 80,
    ),
  ];

  Future<void> _latencia() =>
      Future.delayed(Duration(milliseconds: 350 + _rand.nextInt(350)));

  @override
  Usuario? get usuarioAtual => _usuario;

  /// No modo demonstração não há sessão salva: sempre começa pelo login.
  @override
  Future<Usuario?> restaurarSessao() async => null;

  @override
  Future<Usuario> login(String email, String senha) async {
    await _latencia();
    final e = email.trim().toLowerCase();
    if (e.isEmpty || senha.length < 4) {
      throw const ApiException('CREDENCIAIS_INVALIDAS', 'E-mail ou senha inválidos.');
    }
    if (e.startsWith('rh@') || e.startsWith('gestor@')) {
      throw const ApiException(
        'PERFIL_CANAL_INCOMPATIVEL',
        'Este acesso é de Gestor/RH. Use o módulo web no navegador.',
      );
    }
    _usuario = Usuario(
      id: 10,
      nome: 'Lucas Ferreira',
      email: e,
      empresa: 'Empresa Demo',
      cargo: 'Analista de Suporte',
    );
    return _usuario!;
  }

  @override
  Future<void> logout() async {
    _usuario = null;
  }

  List<RegistroPonto> _doDia(DateTime dia) =>
      _registros.where((r) => Fmt.mesmoDia(r.dataHora, dia)).toList()
        ..sort((a, b) => a.dataHora.compareTo(b.dataHora));

  @override
  Future<TipoMarcacao> proximoTipo() async {
    return Jornada.proximoTipo(_doDia(DateTime.now()));
  }

  @override
  Future<ResultadoRegistro> registrarPonto({
    required TipoMarcacao tipo,
    required double latitude,
    required double longitude,
    required double precisaoMetros,
  }) async {
    await _latencia();
    if (_locais.isEmpty) {
      throw const ApiException('SEM_LOCAL_VINCULADO', 'Você não tem nenhum local autorizado. Fale com o RH.');
    }

    // Modo demo: posiciona a Sede onde o aparelho está, se estiver longe de tudo.
    if (!_calibrado) {
      _calibrado = true;
      final longe = _locais.every(
        (l) => haversineMetros(latitude, longitude, l.latitude, l.longitude) > 5000,
      );
      if (longe) {
        _locais = [
          _locais.first.copyWith(latitude: latitude, longitude: longitude),
          ..._locais.skip(1),
        ];
      }
    }

    // Mesma regra do back-end: local mais próximo; aceita se distância <= raio.
    LocalAutorizado? maisProximo;
    var menor = double.infinity;
    for (final l in _locais) {
      final d = haversineMetros(latitude, longitude, l.latitude, l.longitude);
      if (d < menor) {
        menor = d;
        maisProximo = l;
      }
    }
    final aceito = menor <= maisProximo!.raioMetros;
    final reg = RegistroPonto(
      id: _proximoId++,
      tipo: tipo,
      dataHora: DateTime.now(), // "relógio do servidor"
      aceito: aceito,
      localNome: maisProximo.nome,
      distanciaMetros: menor,
    );
    _registros.add(reg);
    return ResultadoRegistro(
      registro: reg,
      localNome: maisProximo.nome,
      raioMetros: maisProximo.raioMetros,
      distanciaMetros: menor,
    );
  }

  @override
  Future<List<RegistroPonto>> historico(DateTime inicio, DateTime fim) async {
    await _latencia();
    return _registros
        .where((r) => !r.dataHora.isBefore(inicio) && r.dataHora.isBefore(fim))
        .toList()
      ..sort((a, b) => b.dataHora.compareTo(a.dataHora));
  }

  @override
  Future<PainelHoras> painel(DateTime mes) async {
    await _latencia();
    final agora = DateTime.now();
    final hoje = Fmt.inicioDoDia(agora);
    final inicioSemana = hoje.subtract(Duration(days: hoje.weekday - 1));
    final ultimoDia = DateTime(mes.year, mes.month + 1, 0).day;

    var totalMes = Duration.zero;
    var totalSemana = Duration.zero;
    var extras = Duration.zero;
    var faltas = 0;
    var inconsistencias = 0;
    Duration horasHoje = Duration.zero;
    final dias = <DiaResumo>[];

    for (var d = 1; d <= ultimoDia; d++) {
      final dia = DateTime(mes.year, mes.month, d);
      if (dia.isAfter(hoje)) break;
      final batidas = _doDia(dia);
      final util = dia.weekday <= 5;
      final horas = Jornada.horasDoDia(batidas, agora: agora);
      final recusadas = batidas.where((b) => !b.aceito).length;
      final ehHoje = Fmt.mesmoDia(dia, agora);

      StatusDia status;
      if (!util && batidas.isEmpty) {
        status = StatusDia.folga;
      } else if (batidas.where((b) => b.aceito).isEmpty) {
        status = ehHoje ? StatusDia.emAndamento : StatusDia.falta;
      } else if (Jornada.sequenciaCompleta(batidas)) {
        status = StatusDia.ok;
      } else {
        status = ehHoje ? StatusDia.emAndamento : StatusDia.incompleto;
      }

      final extra = (status == StatusDia.ok && horas > _carga) ? horas - _carga : Duration.zero;
      if (status == StatusDia.falta) faltas++;
      if (status == StatusDia.incompleto || recusadas > 0) inconsistencias++;
      totalMes += horas;
      extras += extra;
      if (!dia.isBefore(inicioSemana)) totalSemana += horas;
      if (ehHoje) horasHoje = horas;
      if (status != StatusDia.folga) {
        dias.add(DiaResumo(
          data: dia,
          trabalhado: horas,
          extra: extra,
          status: status,
          recusadas: recusadas,
        ));
      }
    }

    return PainelHoras(
      hoje: horasHoje,
      semana: totalSemana,
      mes: totalMes,
      extrasMes: extras,
      faltasMes: faltas,
      inconsistenciasMes: inconsistencias,
      cargaDiaria: _carga,
      dias: dias.reversed.toList(),
    );
  }

  @override
  Future<List<LocalAutorizado>> meusLocais() async {
    await _latencia();
    return _locais;
  }

  // ─── Dados de demonstração ─────────────────────────────────────────────
  void _gerarHistorico() {
    final hoje = Fmt.inicioDoDia(DateTime.now());
    for (var i = 30; i >= 1; i--) {
      final dia = hoje.subtract(Duration(days: i));
      if (dia.weekday > 5) continue;
      if (i == 9) continue; // um dia de falta
      DateTime h(int hh, int mm) => DateTime(dia.year, dia.month, dia.day, hh, mm);
      final atraso = _rand.nextInt(16);
      final extra = _rand.nextInt(4) == 0 ? 30 + _rand.nextInt(60) : _rand.nextInt(10);

      void add(TipoMarcacao t, DateTime quando, {bool aceito = true, double dist = 18}) {
        _registros.add(RegistroPonto(
          id: _proximoId++,
          tipo: t,
          dataHora: quando,
          aceito: aceito,
          localNome: 'Sede',
          distanciaMetros: aceito ? dist + _rand.nextInt(40) : 230,
        ));
      }

      if (i == 4) {
        // tentativa recusada antes da entrada válida
        add(TipoMarcacao.entrada, h(7, 52), aceito: false);
      }
      add(TipoMarcacao.entrada, h(8, atraso));
      add(TipoMarcacao.inicioIntervalo, h(12, _rand.nextInt(10)));
      add(TipoMarcacao.fimIntervalo, h(13, _rand.nextInt(10)));
      if (i == 13) continue; // dia sem saída → incompleto
      add(TipoMarcacao.saida, h(17, 0).add(Duration(minutes: atraso + extra)));
    }
  }
}
