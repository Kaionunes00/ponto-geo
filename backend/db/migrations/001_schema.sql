-- 001 — Esquema do MVP (CONTEXTO, seção 11).
-- Diferença em relação à DDL sugerida: funcionario.carga_horaria_diaria aceita NULL,
-- para a regra 10.3 ("sem carga cadastrada: não calcula hora extra e sinaliza").
-- Ver docs/decisoes.md (D-004).

CREATE TABLE empresa (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  nome          VARCHAR(150) NOT NULL,
  cnpj          CHAR(14)     NOT NULL UNIQUE,          -- só dígitos
  endereco_sede VARCHAR(255) NOT NULL,
  ativo         BOOLEAN      NOT NULL DEFAULT TRUE,
  criado_em     TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE usuario (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  empresa_id  INT          NOT NULL,
  nome        VARCHAR(150) NOT NULL,
  email       VARCHAR(150) NOT NULL UNIQUE,
  senha_hash  VARCHAR(255) NOT NULL,                   -- bcrypt
  perfil      ENUM('FUNCIONARIO','GESTOR_RH') NOT NULL,
  ativo       BOOLEAN      NOT NULL DEFAULT TRUE,
  criado_em   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_usuario_empresa FOREIGN KEY (empresa_id) REFERENCES empresa(id),
  INDEX idx_usuario_empresa (empresa_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE funcionario (
  id                    INT AUTO_INCREMENT PRIMARY KEY,
  usuario_id            INT          NOT NULL UNIQUE,
  matricula             VARCHAR(30)  NOT NULL UNIQUE,
  cargo                 VARCHAR(100) NOT NULL,
  carga_horaria_diaria  DECIMAL(4,2) NULL,             -- ex.: 8.00; NULL = cadastro incompleto
  dias_trabalho         VARCHAR(30)  NOT NULL,         -- ex.: 'SEG,TER,QUA,QUI,SEX'
  CONSTRAINT fk_funcionario_usuario FOREIGN KEY (usuario_id) REFERENCES usuario(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE local_autorizado (
  id           INT AUTO_INCREMENT PRIMARY KEY,
  empresa_id   INT           NOT NULL,
  nome         VARCHAR(100)  NOT NULL,
  tipo         ENUM('SEDE','UNIDADE','HOME_OFFICE') NOT NULL,
  endereco     VARCHAR(255)  NOT NULL,
  latitude     DECIMAL(10,7) NOT NULL,
  longitude    DECIMAL(10,7) NOT NULL,
  raio_metros  INT           NOT NULL,
  ativo        BOOLEAN       NOT NULL DEFAULT TRUE,
  CONSTRAINT fk_local_empresa FOREIGN KEY (empresa_id) REFERENCES empresa(id),
  CONSTRAINT ck_local_raio CHECK (raio_metros > 0),
  CONSTRAINT ck_local_lat CHECK (latitude BETWEEN -90 AND 90),
  CONSTRAINT ck_local_lng CHECK (longitude BETWEEN -180 AND 180),
  INDEX idx_local_empresa (empresa_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE funcionario_local (
  funcionario_id INT NOT NULL,
  local_id       INT NOT NULL,
  PRIMARY KEY (funcionario_id, local_id),
  CONSTRAINT fk_fl_funcionario FOREIGN KEY (funcionario_id) REFERENCES funcionario(id),
  CONSTRAINT fk_fl_local       FOREIGN KEY (local_id)       REFERENCES local_autorizado(id),
  INDEX idx_fl_local (local_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Imutável (RNF003): o usuário da aplicação só tem SELECT e INSERT aqui (ver 002).
CREATE TABLE registro_ponto (
  id                  BIGINT AUTO_INCREMENT PRIMARY KEY,
  funcionario_id      INT           NOT NULL,
  tipo                ENUM('ENTRADA','INICIO_INTERVALO','FIM_INTERVALO','SAIDA') NOT NULL,
  data_hora_servidor  DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,   -- relógio do servidor (RNF002)
  latitude            DECIMAL(10,7) NOT NULL,
  longitude           DECIMAL(10,7) NOT NULL,
  precisao_metros     DECIMAL(8,2)  NULL,
  local_id            INT           NULL,               -- local mais próximo considerado
  distancia_metros    DECIMAL(10,2) NULL,
  situacao            ENUM('ACEITO','RECUSADO') NOT NULL,
  CONSTRAINT fk_registro_funcionario FOREIGN KEY (funcionario_id) REFERENCES funcionario(id),
  CONSTRAINT fk_registro_local       FOREIGN KEY (local_id)       REFERENCES local_autorizado(id),
  INDEX idx_func_data (funcionario_id, data_hora_servidor),
  INDEX idx_registro_data (data_hora_servidor)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
