import '../models/models.dart';

/// Erro de negócio ou de conexão vindo da API.
/// Códigos previstos: CREDENCIAIS_INVALIDAS, PERFIL_CANAL_INCOMPATIVEL,
/// USUARIO_INATIVO, SEM_LOCAL_VINCULADO, SEM_CONEXAO, SESSAO_EXPIRADA.
class ApiException implements Exception {
  final String codigo;
  final String mensagem;
  const ApiException(this.codigo, this.mensagem);

  static const semConexao =
      ApiException('SEM_CONEXAO', 'Não foi possível conectar ao servidor. Verifique sua internet.');

  @override
  String toString() => '$codigo: $mensagem';
}

/// Contrato entre o app e o back-end (rotas da seção 12 do CONTEXTO).
/// Existem duas implementações: [MockApiService] (dados de demonstração)
/// e [HttpApiService] (API real em Node.js + Express).
abstract class ApiService {
  Usuario? get usuarioAtual;

  /// Ao abrir o app: recupera a sessão salva (token no armazenamento seguro)
  /// e confere no servidor (GET /auth/me). Devolve null se não houver sessão válida.
  Future<Usuario?> restaurarSessao();

  /// POST /auth/login  (canal = "app"; Gestor/RH é recusado no app)
  Future<Usuario> login(String email, String senha);

  /// POST /auth/logout
  Future<void> logout();

  /// GET /ponto/proximo-tipo
  Future<TipoMarcacao> proximoTipo();

  /// POST /ponto — o servidor valida a localização e define o horário.
  /// Uma batida RECUSADA não é erro: volta com registro.aceito == false.
  Future<ResultadoRegistro> registrarPonto({
    required TipoMarcacao tipo,
    required double latitude,
    required double longitude,
    required double precisaoMetros,
  });

  /// GET /ponto/historico?inicio=&fim=
  Future<List<RegistroPonto>> historico(DateTime inicio, DateTime fim);

  /// GET /ponto/painel?mes=YYYY-MM
  Future<PainelHoras> painel(DateTime mes);

  /// GET /ponto/locais — locais autorizados vinculados ao funcionário.
  Future<List<LocalAutorizado>> meusLocais();
}
