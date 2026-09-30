-- Tabla principal del módulo de Clientes (ficha de cliente).
--
-- Convención de columnas tipo "catálogo" (tipo_documento, canal_origen):
-- VARCHAR + CHECK en vez de un ENUM nativo de Postgres, para poder agregar
-- valores nuevos en el futuro con un simple ALTER TABLE.

CREATE TABLE clientes (
    id                      BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    tipo_documento          VARCHAR(10)  NOT NULL
                            CHECK (tipo_documento IN ('DNI', 'RUC', 'CE')),
    numero_documento        VARCHAR(20)  NOT NULL UNIQUE,

    nombre_o_razon_social   VARCHAR(150) NOT NULL,

    telefono                VARCHAR(20),
    email_principal         VARCHAR(150),
    direccion               VARCHAR(300),
    distrito                VARCHAR(100),

    canal_origen            VARCHAR(20)  NOT NULL
                            CHECK (canal_origen IN ('PRESENCIAL', 'LLAMADA', 'WHATSAPP', 'WEB')),

    activo                  BOOLEAN      NOT NULL DEFAULT TRUE,

    notas_comerciales       JSONB,
    datos_contacto          JSONB,

    created_at              TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at              TIMESTAMPTZ  NOT NULL DEFAULT now()
);

COMMENT ON TABLE clientes IS 'Ficha de clientes del módulo CRM (INNOVAQ)';
