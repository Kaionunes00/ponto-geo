import 'services/api_service.dart';
import 'services/http_api_service.dart';
import 'services/location_service.dart';
import 'services/mock_api_service.dart';
import 'services/sessao.dart';

/// Por padrão o app usa a API real (back-end Node.js).
/// Modo demonstração, sem back-end:
///   flutter run --dart-define=USAR_MOCK=true
const bool usarMock = bool.fromEnvironment('USAR_MOCK', defaultValue: false);

/// URL base da API.
/// - Emulador Android: o PC é 10.0.2.2 (padrão abaixo).
/// - Celular físico: IP do PC na mesma rede Wi-Fi, por exemplo:
///   flutter run --dart-define=API_URL=http://192.168.0.10:3000/api
/// A porta é a API_PORT do .env da raiz do repositório.
const String apiBaseUrl = String.fromEnvironment('API_URL', defaultValue: 'http://10.0.2.2:3000/api');

final ApiService api = usarMock
    ? MockApiService()
    : HttpApiService(apiBaseUrl, aoExpirarSessao: Sessao.expirou);
final LocationService gps = LocationService();
