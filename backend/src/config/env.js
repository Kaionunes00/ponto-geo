import dotenv from 'dotenv';

// Fora do Docker, as variáveis vêm do backend/.env (opcional).
dotenv.config({ quiet: true });

const env = process.env;

export const config = {
  nodeEnv: env.NODE_ENV ?? 'development',
  porta: Number(env.PORT ?? 3000),
  corsOrigin: env.CORS_ORIGIN ?? 'http://localhost:5173',

  db: {
    host: env.DB_HOST ?? 'localhost',
    porta: Number(env.DB_PORT ?? 3306),
    nome: env.DB_NAME ?? 'ponto_geo',
    // Usuário da aplicação: sem UPDATE/DELETE em registro_ponto (RNF003).
    usuario: env.DB_USER ?? 'ponto_app',
    senha: env.DB_PASSWORD ?? '',
  },

  jwt: {
    segredo: env.JWT_SECRET ?? '',
    expiraEm: env.JWT_EXPIRES_IN ?? '12h',
  },
};

export const ehTeste = config.nodeEnv === 'test';
