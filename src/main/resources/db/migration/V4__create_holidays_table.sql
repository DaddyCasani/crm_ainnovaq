-- Holidays module: Peruvian national holidays used by BusinessDayCalculator
-- to skip non-working days when computing due dates. Seeded here (instead
-- of hardcoded in Java) so next year's dates can be added with a plain
-- INSERT, without touching source code or redeploying.

CREATE TABLE holidays (
    id    BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    date  DATE         NOT NULL UNIQUE,
    name  VARCHAR(150) NOT NULL
);

COMMENT ON TABLE holidays IS 'Peruvian national holidays, used to skip non-working days (INNOVAQ CRM)';

-- 2026 national holidays (source: gob.pe/feriados, 16 confirmed as of this migration).
INSERT INTO holidays (date, name) VALUES
    ('2026-01-01', 'Año Nuevo'),
    ('2026-04-02', 'Jueves Santo'),
    ('2026-04-03', 'Viernes Santo'),
    ('2026-05-01', 'Día del Trabajo'),
    ('2026-06-07', 'Batalla de Arica y Día de la Bandera'),
    ('2026-06-29', 'San Pedro y San Pablo'),
    ('2026-07-23', 'Día de la Fuerza Aérea del Perú'),
    ('2026-07-28', 'Fiestas Patrias'),
    ('2026-07-29', 'Fiestas Patrias'),
    ('2026-08-06', 'Batalla de Junín'),
    ('2026-08-30', 'Santa Rosa de Lima'),
    ('2026-10-08', 'Combate de Angamos'),
    ('2026-11-01', 'Día de Todos los Santos'),
    ('2026-12-08', 'Inmaculada Concepción'),
    ('2026-12-09', 'Batalla de Ayacucho'),
    ('2026-12-25', 'Navidad');
