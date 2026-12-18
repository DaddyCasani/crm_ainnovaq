-- =============================================================================
-- CRM AINNOVAQ - Seed Limpio para Produccion / Sustentacion
-- =============================================================================
-- Uso recomendado (despues de que Flyway haya creado las tablas V1..V15):
--   psql "$DATABASE_URL" -f scripts/seed_produccion_ainnovaq.sql
--
-- Contrasena de todos los usuarios sembrados (para pruebas / demo): Admin123!
-- Las fechas de servicios y plazos se calculan relativas a CURRENT_DATE para
-- que las alertas (vencidos, por vencer, SUNARP) siempre luzcan vigentes.
-- =============================================================================

BEGIN;

TRUNCATE TABLE
    audit_log,
    dispatches,
    deliverables,
    contracted_services,
    contact_history,
    customers
RESTART IDENTITY CASCADE;

-- Mantener al admin de Flyway (admin@innovaq.com) con contrasena conocida Admin123!
INSERT INTO users (email, password_hash, role, active)
VALUES (
    'admin@innovaq.com',
    '$2a$10$AOuHBvX8u1WrnLCakyYtKur7mzsjEurxYzgFRNb/sgg0E168t3bwG',
    'ADMIN',
    TRUE
)
ON CONFLICT (email) DO UPDATE
SET password_hash = EXCLUDED.password_hash,
    role = 'ADMIN',
    active = TRUE;

DELETE FROM users WHERE email <> 'admin@innovaq.com';

INSERT INTO users (email, password_hash, role, active) VALUES
    ('arq.pamela@ainnovaq.com', '$2a$10$AOuHBvX8u1WrnLCakyYtKur7mzsjEurxYzgFRNb/sgg0E168t3bwG', 'ADMIN', TRUE),
    ('arq.luis@ainnovaq.com',   '$2a$10$AOuHBvX8u1WrnLCakyYtKur7mzsjEurxYzgFRNb/sgg0E168t3bwG', 'EMPLOYEE', TRUE),
    ('arq.ana@ainnovaq.com',    '$2a$10$AOuHBvX8u1WrnLCakyYtKur7mzsjEurxYzgFRNb/sgg0E168t3bwG', 'EMPLOYEE', TRUE);

-- -----------------------------------------------------------------------------
-- 1. Clientes reales / representativos de AINNOVAQ (Arequipa)
--    Nota: tras correr scripts/preparar-drive-demo.mjs se actualizan
--    drive_folder_id y drive_folder_url hacia tu carpeta personal de Google Drive.
-- -----------------------------------------------------------------------------
INSERT INTO customers (
    id, document_type, document_number, legal_name, phone, primary_email,
    address, district, origin_channel, active, commercial_notes, contact_data,
    whatsapp, project_type, referred_by, notes, created_at, updated_at
) OVERRIDING SYSTEM VALUE VALUES
    (
        1, 'RUC', '20456789123', 'Constructora Los Andes SAC',
        '958412360', 'gerencia@losandes.com.pe',
        'Av. Ejercito 742, Urb. Orrantia', 'Yanahuara', 'IN_PERSON', TRUE,
        '[{"date":"2026-11-10","text":"Cliente corporativo recurrente para licencias multifamiliares."}]'::jsonb,
        '{"contactPerson":"Ing. Carlos Mendoza","role":"Gerente de Proyectos"}'::jsonb,
        '958412360', 'CONSTRUCCION', 'Recomendacion directa',
        'Requiere entregables CAD y memoria descriptiva visada para presentacion municipal.',
        NOW() - INTERVAL '45 days', NOW() - INTERVAL '2 days'
    ),
    (
        2, 'RUC', '20601234891', 'Inmobiliaria Misti Sur EIRL',
        '959321450', 'proyectos@mistisur.pe',
        'Av. Cayma 418, Of. 302', 'Cayma', 'WHATSAPP', TRUE,
        '[{"date":"2026-11-18","text":"Prioridad en saneamiento de lotes en Cayma y Cerro Colorado."}]'::jsonb,
        '{"contactPerson":"Arq. Sofia Delgado","role":"Jefa de Saneamiento"}'::jsonb,
        '959321450', 'SANEAMIENTO', 'Redes sociales / Meta',
        'Solicita enlaces de seguimiento por WhatsApp para coordinar firmas con notaria.',
        NOW() - INTERVAL '38 days', NOW() - INTERVAL '1 day'
    ),
    (
        3, 'DNI', '78865623', 'Raquel Coaquira Mamani',
        '954118290', 'rcoaquira.aqp@gmail.com',
        'Calle Los Arces 215, Residencial La Marina', 'Cayma', 'IN_PERSON', TRUE,
        '[]'::jsonb,
        '{"contactPerson":"Raquel Coaquira"}'::jsonb,
        '954118290', 'SANEAMIENTO', 'SUNARP Arequipa',
        'Regularizacion de declaratoria de fabrica e independizacion de 2 departamentos.',
        NOW() - INTERVAL '30 days', NOW() - INTERVAL '3 days'
    ),
    (
        4, 'DNI', '46765342', 'Juan Marco Quispe Condori',
        '956204118', 'jmarco.quispe@gmail.com',
        'Urb. Las Flores Mz. C Lt. 14', 'Cerro Colorado', 'PHONE_CALL', TRUE,
        '[]'::jsonb,
        '{"contactPerson":"Juan Marco Quispe"}'::jsonb,
        '956204118', 'LICENCIA', 'Cartel de obra en Cerro Colorado',
        'Tramite de licencia de edificacion Modalidad B (vivienda bifamiliar 3 pisos).',
        NOW() - INTERVAL '25 days', NOW() - INTERVAL '2 days'
    ),
    (
        5, 'RUC', '20558901234', 'Inversiones El Mirador del Chili SAC',
        '957883210', 'obras@miradordelchili.pe',
        'Calle Santa Catalina 312', 'Cercado', 'WEB', TRUE,
        '[]'::jsonb,
        '{"contactPerson":"Luis Fernando Paredes","role":"Administrador"}'::jsonb,
        '957883210', 'CONSTRUCCION', 'Sitio web institucional',
        'Edificio comercial de 5 niveles con remodelacion de fachada en zona monumental.',
        NOW() - INTERVAL '22 days', NOW() - INTERVAL '4 days'
    ),
    (
        6, 'RUC', '20609988776', 'Clinica Dental Sonrisa Arequipa EIRL',
        '952664109', 'admin@sonrisaarequipa.pe',
        'Av. Dolores 188', 'Jose Luis Bustamante y Rivero', 'WHATSAPP', TRUE,
        '[]'::jsonb,
        '{"contactPerson":"Dra. Valeria Ccahuana"}'::jsonb,
        '952664109', 'DISENO_INTERIOR', 'Cliente referido por Constructora Los Andes',
        'Diseno interior de consultorios, distribucion electrica y recorrido virtual 360.',
        NOW() - INTERVAL '19 days', NOW() - INTERVAL '1 day'
    ),
    (
        7, 'DNI', '44821905', 'Maria Fernanda Lopez Paredes',
        '951773482', 'mflopez.aqp@gmail.com',
        'Av. Progreso 510', 'Miraflores', 'IN_PERSON', TRUE,
        '[]'::jsonb,
        '{"contactPerson":"Maria Fernanda Lopez"}'::jsonb,
        '951773482', 'LICENCIA', 'Visita presencial a oficina Cercado',
        'Ampliacion de segundo y tercer nivel con planos estructurales y sanitarios.',
        NOW() - INTERVAL '16 days', NOW() - INTERVAL '2 days'
    ),
    (
        8, 'DNI', '76837209', 'Leon Larregui Gutierrez',
        '950112233', 'leon.gutierrez@gmail.com',
        'Sector Congata Km 8.5', 'Uchumayo', 'WHATSAPP', TRUE,
        '[]'::jsonb,
        '{"contactPerson":"Leon Larregui"}'::jsonb,
        '950112233', 'SANEAMIENTO', 'Google Maps',
        'Subdivision de predio rustico-urbano y levantamiento topografico georreferenciado.',
        NOW() - INTERVAL '14 days', NOW() - INTERVAL '1 day'
    ),
    (
        9, 'RUC', '20604455123', 'Consorcio Habitacional Selva Alegre SAC',
        '953849102', 'expedientes@selvaalegre.pe',
        'Av. Roosvelt 409', 'Alto Selva Alegre', 'WEB', TRUE,
        '[]'::jsonb,
        '{"contactPerson":"Arq. Piero Zevallos"}'::jsonb,
        '953849102', 'CONSTRUCCION', 'Licitacion privada',
        'Conformidad de obra y declaratoria de edificacion para conjunto residencial.',
        NOW() - INTERVAL '12 days', NOW() - INTERVAL '1 day'
    ),
    (
        10, 'RUC', '20498112233', 'Estudio Juridico Valdivia & Asociados',
        '959008172', 'notaria@valdiviaasociados.pe',
        'Calle Mercaderes 224, Int. 201', 'Cercado', 'PHONE_CALL', TRUE,
        '[]'::jsonb,
        '{"contactPerson":"Dr. Hernan Valdivia"}'::jsonb,
        '959008172', 'SANEAMIENTO', 'Alianza con notaria local',
        'Rectificacion de areas, linderos y medidas perimetricas para saneamiento notarial.',
        NOW() - INTERVAL '9 days', NOW()
    );

-- -----------------------------------------------------------------------------
-- 2. Historial de contacto
-- -----------------------------------------------------------------------------
INSERT INTO contact_history (id, customer_id, channel, summary, detail, contact_date, created_at)
OVERRIDING SYSTEM VALUE VALUES
    (1, 1, 'IN_PERSON', 'Reunion inicial y entrega de partida registral', 'Se reviso certificado de parametros urbanisticos de Yanahuara.', NOW() - INTERVAL '44 days', NOW() - INTERVAL '44 days'),
    (2, 1, 'WHATSAPP', 'Validacion de anteproyecto arquitectonico', 'Cliente aprobo distribucion de estacionamientos y fachada.', NOW() - INTERVAL '10 days', NOW() - INTERVAL '10 days'),
    (3, 2, 'WHATSAPP', 'Envio de cotizacion para 2 expedientes de saneamiento', 'Se acordo entrega por fases con validacion registral.', NOW() - INTERVAL '35 days', NOW() - INTERVAL '35 days'),
    (4, 3, 'IN_PERSON', 'Inspeccion tecnica en predio de Residencial La Marina', 'Levantamiento de medidas reales de 1er y 2do nivel.', NOW() - INTERVAL '27 days', NOW() - INTERVAL '27 days'),
    (5, 4, 'PHONE_CALL', 'Confirmacion de requisitos para Modalidad B', 'Cliente envio copia literal y recibo de arbitrios al dia.', NOW() - INTERVAL '20 days', NOW() - INTERVAL '20 days'),
    (6, 5, 'WEB', 'Registro de requerimiento de remodelacion comercial', 'Coordinacion previa con Direccion Desconcentrada de Cultura.', NOW() - INTERVAL '18 days', NOW() - INTERVAL '18 days'),
    (7, 6, 'WHATSAPP', 'Revision de paleta de materiales y mobiliario clinico', 'Aprobacion de acabados de recepcion y sala de espera.', NOW() - INTERVAL '15 days', NOW() - INTERVAL '15 days'),
    (8, 7, 'IN_PERSON', 'Firma de planos de arquitectura y memoria descriptiva', 'Listo para ingreso por mesa de partes municipal.', NOW() - INTERVAL '8 days', NOW() - INTERVAL '8 days'),
    (9, 8, 'WHATSAPP', 'Coordinacion de brigada topografica en Uchumayo', 'Toma de puntos con GPS diferencial programada.', NOW() - INTERVAL '6 days', NOW() - INTERVAL '6 days'),
    (10, 9, 'WEB', 'Seguimiento a observaciones de conformidad de obra', 'Subsanacion en revision final por area tecnica.', NOW() - INTERVAL '4 days', NOW() - INTERVAL '4 days');

-- -----------------------------------------------------------------------------
-- 3. Servicios contratados (distribucion realista para Dashboard y Alertas)
-- -----------------------------------------------------------------------------
INSERT INTO contracted_services (
    id, customer_id, code, service_name, contract_date, promised_date, status,
    created_at, updated_at, taken_by_user_id
) OVERRIDING SYSTEM VALUE VALUES
    -- EN PROGRESO (Vencidos -> alerta roja)
    (1, 3, 'SRV-2026-001', 'Declaratoria de fabrica Ley 27157 - Cayma', NOW() - INTERVAL '18 days', CURRENT_DATE - 3, 'IN_PROGRESS', NOW() - INTERVAL '18 days', NOW() - INTERVAL '1 day', (SELECT id FROM users WHERE email = 'arq.luis@ainnovaq.com')),
    (2, 5, 'SRV-2026-002', 'Anteproyecto comercial zona monumental Cercado', NOW() - INTERVAL '15 days', CURRENT_DATE - 1, 'IN_PROGRESS', NOW() - INTERVAL '15 days', NOW() - INTERVAL '1 day', (SELECT id FROM users WHERE email = 'arq.ana@ainnovaq.com')),

    -- EN PROGRESO (Por vencer pronto -> alerta ambar)
    (3, 4, 'SRV-2026-003', 'Licencia de edificacion Modalidad B - Cerro Colorado', NOW() - INTERVAL '12 days', CURRENT_DATE + 1, 'IN_PROGRESS', NOW() - INTERVAL '12 days', NOW() - INTERVAL '12 hours', (SELECT id FROM users WHERE email = 'arq.luis@ainnovaq.com')),
    (4, 8, 'SRV-2026-004', 'Levantamiento topografico y subdivision Uchumayo', NOW() - INTERVAL '10 days', CURRENT_DATE + 2, 'IN_PROGRESS', NOW() - INTERVAL '10 days', NOW() - INTERVAL '6 hours', (SELECT id FROM users WHERE email = 'arq.pamela@ainnovaq.com')),

    -- EN PROGRESO (Sin asignar -> /servicios/sin-asignar)
    (5, 10, 'SRV-2026-005', 'Rectificacion de areas y linderos notariales', NOW() - INTERVAL '4 days', CURRENT_DATE + 6, 'IN_PROGRESS', NOW() - INTERVAL '4 days', NOW() - INTERVAL '4 days', NULL),
    (6, 9,  'SRV-2026-006', 'Subsanacion de conformidad de obra Selva Alegre', NOW() - INTERVAL '2 days', CURRENT_DATE + 9, 'IN_PROGRESS', NOW() - INTERVAL '2 days', NOW() - INTERVAL '2 days', NULL),

    -- LISTOS PARA DESPACHAR (para probar envios en vivo durante la sustentacion)
    (7, 1, 'SRV-2026-007', 'Expediente tecnico multifamiliar 5 pisos Yanahuara', NOW() - INTERVAL '14 days', CURRENT_DATE + 3, 'READY_FOR_DELIVERY', NOW() - INTERVAL '14 days', NOW() - INTERVAL '4 hours', (SELECT id FROM users WHERE email = 'arq.pamela@ainnovaq.com')),
    (8, 2, 'SRV-2026-008', 'Independizacion y reglamento interno Misti Sur', NOW() - INTERVAL '11 days', CURRENT_DATE + 4, 'READY_FOR_DELIVERY', NOW() - INTERVAL '11 days', NOW() - INTERVAL '3 hours', (SELECT id FROM users WHERE email = 'arq.luis@ainnovaq.com')),
    (9, 6, 'SRV-2026-009', 'Diseno interior y recorrido virtual 360 Clinica Dental', NOW() - INTERVAL '9 days', CURRENT_DATE + 2, 'READY_FOR_DELIVERY', NOW() - INTERVAL '9 days', NOW() - INTERVAL '2 hours', (SELECT id FROM users WHERE email = 'arq.ana@ainnovaq.com')),
    (10, 7, 'SRV-2026-010', 'Planos de ampliacion y licencia residencial Miraflores', NOW() - INTERVAL '7 days', CURRENT_DATE + 5, 'READY_FOR_DELIVERY', NOW() - INTERVAL '7 days', NOW() - INTERVAL '1 hour', (SELECT id FROM users WHERE email = 'arq.pamela@ainnovaq.com')),

    -- ENTREGADOS (con historial de despachos y tracking SUNARP)
    (11, 1, 'SRV-2026-011', 'Certificado de parametros y planos preliminares', NOW() - INTERVAL '40 days', CURRENT_DATE - 18, 'DELIVERED', NOW() - INTERVAL '40 days', NOW() - INTERVAL '19 days', (SELECT id FROM users WHERE email = 'arq.pamela@ainnovaq.com')),
    (12, 2, 'SRV-2026-012', 'Saneamiento fisico legal Lote B-14 Cayma (SUNARP)', NOW() - INTERVAL '32 days', CURRENT_DATE - 10, 'DELIVERED', NOW() - INTERVAL '32 days', NOW() - INTERVAL '10 days', (SELECT id FROM users WHERE email = 'arq.luis@ainnovaq.com')),
    (13, 3, 'SRV-2026-013', 'Planos de ubicacion, localizacion y catastro', NOW() - INTERVAL '28 days', CURRENT_DATE - 12, 'DELIVERED', NOW() - INTERVAL '28 days', NOW() - INTERVAL '12 days', (SELECT id FROM users WHERE email = 'arq.ana@ainnovaq.com')),
    (14, 6, 'SRV-2026-014', 'Modelado 3D BIM y arquitectura interior Fase 1', NOW() - INTERVAL '24 days', CURRENT_DATE - 7, 'DELIVERED', NOW() - INTERVAL '24 days', NOW() - INTERVAL '7 days', (SELECT id FROM users WHERE email = 'arq.ana@ainnovaq.com')),
    (15, 8, 'SRV-2026-015', 'Busqueda catastral e informe tecnico registral', NOW() - INTERVAL '20 days', CURRENT_DATE - 5, 'DELIVERED', NOW() - INTERVAL '20 days', NOW() - INTERVAL '5 days', (SELECT id FROM users WHERE email = 'arq.luis@ainnovaq.com')),
    (16, 10, 'SRV-2026-016', 'Visacion de planos perimetricos municipales', NOW() - INTERVAL '16 days', CURRENT_DATE - 2, 'DELIVERED', NOW() - INTERVAL '16 days', NOW() - INTERVAL '2 days', (SELECT id FROM users WHERE email = 'arq.pamela@ainnovaq.com')),

    -- CANCELADOS
    (17, 5, 'SRV-2026-017', 'Tazacion comercial previa (desistido por cliente)', NOW() - INTERVAL '36 days', CURRENT_DATE - 25, 'CANCELLED', NOW() - INTERVAL '36 days', NOW() - INTERVAL '28 days', (SELECT id FROM users WHERE email = 'arq.luis@ainnovaq.com')),
    (18, 4, 'SRV-2026-018', 'Consulta preliminar de zonificacion (integrado a SRV-003)', NOW() - INTERVAL '22 days', CURRENT_DATE - 15, 'CANCELLED', NOW() - INTERVAL '22 days', NOW() - INTERVAL '19 days', (SELECT id FROM users WHERE email = 'arq.ana@ainnovaq.com'));

-- -----------------------------------------------------------------------------
-- 4. Entregables por servicio
-- -----------------------------------------------------------------------------
INSERT INTO deliverables (
    id, service_id, type, file_name, file_url, uploaded_at, status
) OVERRIDING SYSTEM VALUE VALUES
    -- En progreso
    (1, 1, 'CAD_PLAN',          'Plano_Declaratoria_Fabrica_Cayma.dwg',       'https://drive.google.com/drive/my-drive', NOW() - INTERVAL '5 days', 'IN_REVIEW'),
    (2, 1, 'SUNARP_FILE',       'Memoria_Descriptiva_FOR_SUNARP.pdf',         'https://drive.google.com/drive/my-drive', NOW() - INTERVAL '4 days', 'PENDING_GENERATION'),
    (3, 2, 'CAD_PLAN',          'Anteproyecto_Comercial_Cercado_v2.dwg',      'https://drive.google.com/drive/my-drive', NOW() - INTERVAL '3 days', 'IN_REVIEW'),
    (4, 3, 'MUNICIPAL_LICENSE', 'FUE_Licencia_Edificacion_ModB.pdf',          'https://drive.google.com/drive/my-drive', NOW() - INTERVAL '2 days', 'PENDING_GENERATION'),
    (5, 4, 'CAD_PLAN',          'Plano_Topografico_Georreferenciado_WGS84.dwg', 'https://drive.google.com/drive/my-drive', NOW() - INTERVAL '1 day',  'IN_REVIEW'),

    -- Listos para despacho (estados IN_REVIEW / SIGNED)
    (6,  7, 'CAD_PLAN',          'Planos_Arquitectura_Estructuras_Yanahuara.dwg', 'https://drive.google.com/drive/my-drive', NOW() - INTERVAL '2 days', 'SIGNED'),
    (7,  7, 'MUNICIPAL_LICENSE', 'Expediente_FUE_Firmado_Yanahuara.pdf',          'https://drive.google.com/drive/my-drive', NOW() - INTERVAL '2 days', 'SIGNED'),
    (8,  7, 'VR_MODEL_360',      'Recorrido_Virtual_360_Yanahuara.zip',           'https://drive.google.com/drive/my-drive', NOW() - INTERVAL '1 day',  'IN_REVIEW'),
    (9,  8, 'SUNARP_FILE',       'Reglamento_Interno_Independizacion.pdf',       'https://drive.google.com/drive/my-drive', NOW() - INTERVAL '2 days', 'SIGNED'),
    (10, 8, 'CAD_PLAN',          'Planos_Independizacion_MistiSur.dwg',          'https://drive.google.com/drive/my-drive', NOW() - INTERVAL '1 day',  'SIGNED'),
    (11, 9, 'VR_MODEL_360',      'Tour_360_Clinica_Sonrisa_Arequipa.zip',        'https://drive.google.com/drive/my-drive', NOW() - INTERVAL '1 day',  'SIGNED'),
    (12, 9, 'CAD_PLAN',          'Distribucion_Mobiliario_Iluminacion.dwg',      'https://drive.google.com/drive/my-drive', NOW() - INTERVAL '1 day',  'IN_REVIEW'),
    (13, 10, 'CAD_PLAN',         'Planos_Ampliacion_Miraflores_A1.dwg',          'https://drive.google.com/drive/my-drive', NOW() - INTERVAL '12 hours', 'SIGNED'),
    (14, 10, 'MUNICIPAL_LICENSE','Memoria_Estructural_Sanitaria_Miraflores.pdf', 'https://drive.google.com/drive/my-drive', NOW() - INTERVAL '12 hours', 'SIGNED'),

    -- Ya despachados (SENT / SIGNED)
    (15, 11, 'MUNICIPAL_LICENSE', 'Certificado_Parametros_Yanahuara.pdf',        'https://drive.google.com/drive/my-drive', NOW() - INTERVAL '20 days', 'SENT'),
    (16, 11, 'CAD_PLAN',          'Cabida_Arquitectonica_Preliminar.dwg',        'https://drive.google.com/drive/my-drive', NOW() - INTERVAL '20 days', 'SENT'),
    (17, 12, 'SUNARP_FILE',       'Titulo_Archivado_Esquela_SUNARP.pdf',         'https://drive.google.com/drive/my-drive', NOW() - INTERVAL '11 days', 'SENT'),
    (18, 12, 'CAD_PLAN',          'Plano_Perimetrico_Ubicacion_Cayma.dwg',       'https://drive.google.com/drive/my-drive', NOW() - INTERVAL '11 days', 'SENT'),
    (19, 13, 'CAD_PLAN',          'Plano_Ubicacion_Localizacion_Catastro.dwg',   'https://drive.google.com/drive/my-drive', NOW() - INTERVAL '13 days', 'SENT'),
    (20, 14, 'VR_MODEL_360',      'Render_360_Consultorios_Fase1.zip',           'https://drive.google.com/drive/my-drive', NOW() - INTERVAL '8 days',  'SENT'),
    (21, 14, 'OTHER',             'Presupuesto_Acabados_Clinica.pdf',            'https://drive.google.com/drive/my-drive', NOW() - INTERVAL '8 days',  'SENT'),
    (22, 15, 'SUNARP_FILE',       'Certificado_Busqueda_Catastral_Uchumayo.pdf', 'https://drive.google.com/drive/my-drive', NOW() - INTERVAL '6 days',  'SENT'),
    (23, 16, 'MUNICIPAL_LICENSE', 'Resolucion_Visacion_Planos_Cercado.pdf',      'https://drive.google.com/drive/my-drive', NOW() - INTERVAL '3 days',  'SENT'),
    (24, 16, 'CAD_PLAN',          'Plano_Perimetrico_Visado_Cercado.dwg',        'https://drive.google.com/drive/my-drive', NOW() - INTERVAL '3 days',  'SENT');

-- -----------------------------------------------------------------------------
-- 5. Despachos enviados y tokens de trazabilidad
-- -----------------------------------------------------------------------------
INSERT INTO dispatches (
    id, service_id, recipient_email, subject, drive_folder_url, sent_documents,
    dispatch_status, dispatched_by, dispatched_at, tracking_token,
    first_accessed_at, response_deadline_date, response_received_at
) OVERRIDING SYSTEM VALUE VALUES
    (
        1, 11, 'gerencia@losandes.com.pe',
        'Entrega de documentos - SRV-2026-011',
        'https://drive.google.com/drive/my-drive',
        '[{"deliverableId":15,"fileName":"Certificado_Parametros_Yanahuara.pdf"},{"deliverableId":16,"fileName":"Cabida_Arquitectonica_Preliminar.dwg"}]'::jsonb,
        'SENT', 'arq.pamela@ainnovaq.com', NOW() - INTERVAL '19 days',
        'a1111111-1111-4111-8111-111111111101'::uuid,
        NOW() - INTERVAL '18 days', NULL, NULL
    ),
    (
        2, 12, 'proyectos@mistisur.pe',
        'Entrega de documentos - SRV-2026-012',
        'https://drive.google.com/drive/my-drive',
        '[{"deliverableId":17,"fileName":"Titulo_Archivado_Esquela_SUNARP.pdf"},{"deliverableId":18,"fileName":"Plano_Perimetrico_Ubicacion_Cayma.dwg"}]'::jsonb,
        'SENT', 'arq.luis@ainnovaq.com', NOW() - INTERVAL '10 days',
        'a1111111-1111-4111-8111-111111111102'::uuid,
        NOW() - INTERVAL '9 days', CURRENT_DATE + 2, NULL
    ),
    (
        3, 13, 'rcoaquira.aqp@gmail.com',
        'Entrega de documentos - SRV-2026-013',
        'https://drive.google.com/drive/my-drive',
        '[{"deliverableId":19,"fileName":"Plano_Ubicacion_Localizacion_Catastro.dwg"}]'::jsonb,
        'SENT', 'arq.ana@ainnovaq.com', NOW() - INTERVAL '12 days',
        'a1111111-1111-4111-8111-111111111103'::uuid,
        NOW() - INTERVAL '11 days', NULL, NOW() - INTERVAL '9 days'
    ),
    (
        4, 14, 'admin@sonrisaarequipa.pe',
        'Entrega de documentos - SRV-2026-014',
        'https://drive.google.com/drive/my-drive',
        '[{"deliverableId":20,"fileName":"Render_360_Consultorios_Fase1.zip"},{"deliverableId":21,"fileName":"Presupuesto_Acabados_Clinica.pdf"}]'::jsonb,
        'SENT', 'arq.ana@ainnovaq.com', NOW() - INTERVAL '7 days',
        'a1111111-1111-4111-8111-111111111104'::uuid,
        NULL, NULL, NULL
    ),
    (
        5, 15, 'leon.gutierrez@gmail.com',
        'Entrega de documentos - SRV-2026-015',
        'https://drive.google.com/drive/my-drive',
        '[{"deliverableId":22,"fileName":"Certificado_Busqueda_Catastral_Uchumayo.pdf"}]'::jsonb,
        'SENT', 'arq.luis@ainnovaq.com', NOW() - INTERVAL '5 days',
        'a1111111-1111-4111-8111-111111111105'::uuid,
        NULL, CURRENT_DATE + 5, NULL
    ),
    (
        6, 16, 'notaria@valdiviaasociados.pe',
        'Entrega de documentos - SRV-2026-016',
        'https://drive.google.com/drive/my-drive',
        '[{"deliverableId":23,"fileName":"Resolucion_Visacion_Planos_Cercado.pdf"},{"deliverableId":24,"fileName":"Plano_Perimetrico_Visado_Cercado.dwg"}]'::jsonb,
        'SENT', 'arq.pamela@ainnovaq.com', NOW() - INTERVAL '2 days',
        'a1111111-1111-4111-8111-111111111106'::uuid,
        NULL, CURRENT_DATE + 4, NULL
    );

-- -----------------------------------------------------------------------------
-- 6. Registro de auditoria inicial
-- -----------------------------------------------------------------------------
INSERT INTO audit_log (id, entity_name, entity_id, field_name, old_value, new_value, changed_by, changed_at)
OVERRIDING SYSTEM VALUE VALUES
    (1, 'ContractedService', 7, 'status', 'IN_PROGRESS', 'READY_FOR_DELIVERY', 'arq.pamela@ainnovaq.com', NOW() - INTERVAL '4 hours'),
    (2, 'ContractedService', 8, 'status', 'IN_PROGRESS', 'READY_FOR_DELIVERY', 'arq.luis@ainnovaq.com', NOW() - INTERVAL '3 hours'),
    (3, 'ContractedService', 9, 'status', 'IN_PROGRESS', 'READY_FOR_DELIVERY', 'arq.ana@ainnovaq.com', NOW() - INTERVAL '2 hours'),
    (4, 'ContractedService', 12, 'status', 'READY_FOR_DELIVERY', 'DELIVERED', 'arq.luis@ainnovaq.com', NOW() - INTERVAL '10 days'),
    (5, 'ContractedService', 16, 'status', 'READY_FOR_DELIVERY', 'DELIVERED', 'arq.pamela@ainnovaq.com', NOW() - INTERVAL '2 days');

-- Ajustar secuencias de identidad para nuevas altas sin colisiones
SELECT setval(pg_get_serial_sequence('users', 'id'), COALESCE((SELECT MAX(id) FROM users), 1));
SELECT setval(pg_get_serial_sequence('customers', 'id'), COALESCE((SELECT MAX(id) FROM customers), 1));
SELECT setval(pg_get_serial_sequence('contact_history', 'id'), COALESCE((SELECT MAX(id) FROM contact_history), 1));
SELECT setval(pg_get_serial_sequence('contracted_services', 'id'), COALESCE((SELECT MAX(id) FROM contracted_services), 1));
SELECT setval(pg_get_serial_sequence('deliverables', 'id'), COALESCE((SELECT MAX(id) FROM deliverables), 1));
SELECT setval(pg_get_serial_sequence('dispatches', 'id'), COALESCE((SELECT MAX(id) FROM dispatches), 1));
SELECT setval(pg_get_serial_sequence('audit_log', 'id'), COALESCE((SELECT MAX(id) FROM audit_log), 1));

COMMIT;
