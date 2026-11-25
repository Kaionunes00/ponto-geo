import 'services/api_service.dart';
import 'services/http_api_service.dart';
import 'services/location_service.dart';
import 'services/mock_api_service.dart';

/// true  → dados de demonstração (funciona sem back-end)
/// false → API real (back-end Node.js rodando)
const bool usarMock = true;

/// Emulador Android acessa o PC por 10.0.2.2.
/// Celular físico: use o IP do PC na mesma rede (ex.: http://192.168.0.10:3000/api).
const String apiBaseUrl = 'http://10.0.2.2:3000/api';

final ApiService api = usarMock ? MockApiService() : HttpApiService(apiBaseUrl);
final LocationService gps = LocationService();
