# Arquitectura del Módulo CRM, Expediente Digital y Guía de Integración con el Módulo de Proyectos (Gantt)
**Sistema Integrado AINNOVAQ — Arquitectura · Construcción · Saneamiento Físico Legal**  
*Documento Técnico de Arquitectura de Software, Modelo de Datos y Contrato de Integración*

---

## 1. Visión General del Ecosistema y Separación de Módulos

El sistema empresarial de **AINNOVAQ** está estructurado bajo una arquitectura modular desacoplada basada en el principio de **Separación de Responsabilidades (Separation of Concerns)** y **Diseño Guiado por el Dominio (DDD - Domain-Driven Design)**:

```
┌─────────────────────────────────────────────────────────┐
│              MÓDULO 1: GESTIÓN DE PROYECTOS             │
│         (Planificación, Diagrama de Gantt, Hitos)       │
│  - Definición de fases y tareas internas                │
│  - Fechas de inicio, fin y estimación operativa         │
│  - Dependencias críticas y avance de obra/diseño        │
└────────────────────────────┬────────────────────────────┘
                             │
            Contrato de Integración: Código SRV-2026-XXX
            Evento: "Hito finalizado / Entregable listo"
                             │
                             ▼
┌─────────────────────────────────────────────────────────┐
│            MÓDULO 2: CRM & EXPEDIENTE DIGITAL           │
│     (Cliente 360°, Google Drive, Despachos, Cargos)     │
│  - Custodia legal de clientes (RUC, DNI, Distritos)     │
│  - Repositorio oficial en Google Drive (Expediente)     │
│  - Visor embebido de planos/memorias (Estilo Blackboard)│
│  - Despacho formal (Correo institucional por área)      │
│  - Trazabilidad digital (/r/{token} con lectura real)   │
│  - Cargo Formal de Entrega imprimible en formato A4     │
└─────────────────────────────────────────────────────────┘
```

---

## 2. Decisión Arquitectónica: ¿Dónde debe residir Google Drive y por qué?

### 2.1 El problema de duplicar Google Drive
Si el módulo de proyectos implementa su propia carga a Google Drive de forma aislada al CRM, se producen inconsistencias críticas:
1. **Pérdida de la Fuente Única de la Verdad (Single Source of Truth):** Existirían dos enlaces o carpetas de Drive para un mismo cliente, fragmentando el expediente.
2. **Quiebre de Trazabilidad Legal:** La arquitecta y la gerencia de AINNOVAQ requieren saber **cuándo** se entregó el documento, **quién** lo recibió y **si el cliente abrió el enlace**. El módulo de proyectos no maneja destinatarios, mesas de partes de municipalidades ni tokens de lectura.
3. **Inconsistencia en el Cargo de Entrega:** Cuando se imprime el acta formal de entrega para una municipalidad o cliente, el CRM necesita indexar todos los archivos oficiales que forman el expediente.

### 2.2 La solución recomendada (Arquitectura Centralizada en CRM)
* **Módulo de Proyectos (Gantt):** Su responsabilidad es la **producción y control temporal** (¿quién diseña el plano?, ¿en qué fecha del Gantt debe terminar?, ¿cuál es el porcentaje de avance de la obra?).
* **Módulo CRM (Expediente y Despacho):** Su responsabilidad es la **custodia documental, entrega y formalización** ante el cliente o entidad pública.
* **Integración limpia:** El módulo de proyectos, al marcar completada una tarea que produce un documento (por ejemplo, "Plano Perimétrico U-01" o "Memoria Descriptiva"), simplemente registra el enlace o invoca el endpoint del CRM (`POST /services/{id}/deliverables`), donde el CRM:
  - Lo clasifica según su tipo (`CAD_PLAN`, `SUNARP_FILE`, etc.).
  - Lo enlaza a la carpeta oficial de Drive del cliente.
  - Permite visualizarlo en el visor embebido sin salir del sistema.
  - Lo incluye en el despacho formal por correo institucional y en el **Cargo de Entrega A4**.

---

## 3. Modelo de Base de Datos (Esquema Completo de Tablas)

A continuación se detalla cada una de las tablas del módulo CRM, sus campos, tipos de datos, restricciones y propósitos:

### 3.1 Tabla `customers` (Ficha del Cliente / Razón Social)
Almacena clientes particulares, empresas constructoras y entidades públicas (municipios):

| Columna | Tipo SQL | Restricción | Descripción |
| :--- | :--- | :--- | :--- |
| `id` | `BIGINT GENERATED ALWAYS` | `PRIMARY KEY` | Identificador único del cliente. |
| `document_type` | `VARCHAR(10)` | `CHECK ('DNI', 'RUC', 'CE')` | Tipo de documento de identidad. |
| `document_number` | `VARCHAR(20)` | `UNIQUE, NOT NULL` | Número de DNI (8 dígitos) o RUC (11 dígitos). |
| `legal_name` | `VARCHAR(150)` | `NOT NULL` | Razón Social de empresa/municipio o Nombre Completo. |
| `phone` | `VARCHAR(20)` | `NULLABLE` | Teléfono principal normalizado. |
| `whatsapp` | `VARCHAR(20)` | `NULLABLE` | Número para apertura directa de WhatsApp (`wa.me/51...`). |
| `primary_email` | `VARCHAR(150)` | `NULLABLE` | Correo de contacto principal o mesa de partes. |
| `address` | `VARCHAR(300)` | `NULLABLE` | Dirección física del predio o domicilio fiscal. |
| `district` | `VARCHAR(100)` | `NULLABLE` | Distrito de Arequipa (Cayma, Yanahuara, etc.). |
| `project_type` | `VARCHAR(50)` | `NULLABLE` | `SANEAMIENTO`, `CONSTRUCCION`, `DISENO_INTERIOR`, etc. |
| `origin_channel` | `VARCHAR(20)` | `CHECK ('IN_PERSON', 'PHONE_CALL', 'WHATSAPP', 'WEB')` | Canal por el que llegó el cliente a AINNOVAQ. |
| `referred_by` | `VARCHAR(200)` | `NULLABLE` | Captación / Referencia de cómo llegó el cliente. |
| `active` | `BOOLEAN` | `DEFAULT TRUE` | Estado activo vs baja (inactivo). |
| `commercial_notes`| `JSONB` | `DEFAULT '[]'` | Notas comerciales fechadas del cliente. |
| `notes` | `TEXT` | `NULLABLE` | Observaciones técnicas y legales directas. |
| `photo_url` | `VARCHAR(500)` | `NULLABLE` | Foto de perfil o fachada del predio en S3. |
| `created_at` | `TIMESTAMPTZ` | `DEFAULT now()` | Fecha de registro. |
| `updated_at` | `TIMESTAMPTZ` | `DEFAULT now()` | Última actualización. |

### 3.2 Tabla `contracted_services` (Servicios / Proyectos Contratados)
Representa cada proyecto formalizado con un cliente:

| Columna | Tipo SQL | Restricción | Descripción |
| :--- | :--- | :--- | :--- |
| `id` | `BIGINT GENERATED ALWAYS` | `PRIMARY KEY` | Identificador único del servicio. |
| `customer_id` | `BIGINT` | `FK -> customers(id)` | Cliente propietario del servicio. |
| `code` | `VARCHAR(20)` | `UNIQUE, NOT NULL` | Código comercial (ej. `SRV-2026-037`). |
| `service_name` | `VARCHAR(200)` | `NOT NULL` | Denominación del servicio o proyecto. |
| `contract_date` | `TIMESTAMPTZ` | `DEFAULT now()` | Fecha de inicio / firma del contrato. |
| `promised_date` | `DATE` | `NOT NULL` | Fecha prometida de entrega al cliente. |
| `status` | `VARCHAR(25)` | `CHECK ('IN_PROGRESS', 'READY_FOR_DELIVERY', 'DELIVERED', 'CANCELLED')` | Estado del ciclo de vida del servicio. |
| `taken_by_user_id`| `BIGINT` | `FK -> users(id)` | Usuario responsable técnico asignado en AINNOVAQ. |
| `created_at` | `TIMESTAMPTZ` | `DEFAULT now()` | Creación del registro. |
| `updated_at` | `TIMESTAMPTZ` | `DEFAULT now()` | Última modificación. |

### 3.3 Tabla `deliverables` (Entregables / Planos / Expedientes)
Representa cada archivo técnico final generado para el servicio:

| Columna | Tipo SQL | Restricción | Descripción |
| :--- | :--- | :--- | :--- |
| `id` | `BIGINT GENERATED ALWAYS` | `PRIMARY KEY` | Identificador del entregable. |
| `service_id` | `BIGINT` | `FK -> contracted_services(id)` | Servicio al que pertenece. |
| `type` | `VARCHAR(25)` | `CHECK ('CAD_PLAN', 'VR_MODEL_360', 'SUNARP_FILE', 'MUNICIPAL_LICENSE', 'OTHER')` | Categoría técnica del documento. |
| `file_name` | `VARCHAR(255)` | `NOT NULL` | Nombre del archivo (ej. `plano_arquitectura_01.dwg`). |
| `file_url` | `VARCHAR(500)` | `NOT NULL` | Enlace seguro de Google Drive o vista previa. |
| `status` | `VARCHAR(25)` | `CHECK ('PENDING_GENERATION', 'IN_REVIEW', 'SENT', 'SIGNED')` | Estado del documento en el flujo técnico. |
| `uploaded_at` | `TIMESTAMPTZ` | `DEFAULT now()` | Fecha de registro del entregable. |

### 3.4 Tabla `dispatches` (Despachos Oficiales y Trazabilidad de Entrega)
Registra la notificación formal por correo institucional y genera el comprobante (Cargo):

| Columna | Tipo SQL | Restricción | Descripción |
| :--- | :--- | :--- | :--- |
| `id` | `BIGINT GENERATED ALWAYS` | `PRIMARY KEY` | N° de Despacho (Control `DSP-0000X`). |
| `service_id` | `BIGINT` | `FK -> contracted_services(id)` | Servicio despachado. |
| `recipient_email` | `VARCHAR(150)` | `NOT NULL` | Correo destinatario (cliente o mesa de partes). |
| `subject` | `VARCHAR(255)` | `NOT NULL` | Asunto oficial del correo. |
| `drive_folder_url`| `VARCHAR(500)` | `NULLABLE` | Carpeta compartida oficial de Google Drive. |
| `sent_documents` | `JSONB` | `DEFAULT '[]'` | Array de objetos `[{deliverableId, fileName}]`. |
| `dispatch_status` | `VARCHAR(10)` | `CHECK ('SENT', 'FAILED')` | Resultado de la transmisión SMTP. |
| `dispatched_by` | `VARCHAR(150)` | `NULLABLE` | Remitente oficial (`proyectos@ainnovaq.com` o `saneamiento@ainnovaq.com`). |
| `dispatched_at` | `TIMESTAMPTZ` | `DEFAULT now()` | Fecha y hora exacta de salida. |
| `tracking_token` | `UUID` | `UNIQUE, NOT NULL` | Token criptográfico seguro para el enlace `/r/{token}`. |
| `first_accessed_at`| `TIMESTAMPTZ` | `NULLABLE` | Momento exacto en que el cliente abrió el enlace por primera vez. |
| `response_deadline_date`| `DATE` | `NULLABLE` | Plazo legal de respuesta SUNARP o entidad municipal. |
| `response_received_at` | `TIMESTAMPTZ` | `NULLABLE` | Fecha en que SUNARP o el municipio emitió respuesta. |

### 3.5 Otras Tablas de Soporte
* **`contact_history`:** Historial de llamadas, mensajes de WhatsApp y visitas presenciales con el cliente.
* **`audit_log`:** Auditoría de cada cambio de estado, modificación de fecha prometida y responsable.
* **`users`:** Usuarios del sistema con roles `ADMIN` y `OPERATOR`.
* **`holidays`:** Feriados nacionales y de Arequipa para el cálculo estricto de días hábiles.

---

## 4. Catálogo de Endpoints y Métodos Backend (Spring Boot)

Todos los endpoints están protegidos mediante **JWT** (salvo el endpoint público de tracking `/r/{token}`).

### 4.1 Módulo Clientes (`CustomerController` / `CustomerService`)
* `GET /customers?active=true&page=0&size=20`: Listado paginado de clientes con filtro por estado.
* `POST /customers`: Creación de cliente (valida unicidad de DNI/RUC y formato de teléfono de Perú).
* `GET /customers/{id}`: Detalle 360° del cliente con sus notas comerciales y contacto.
* `PATCH /customers/{id}`: Actualización parcial de datos (distrito, teléfono, correo, estado activo/baja).
* `POST /customers/{id}/notes`: Agrega nota comercial con autor y fecha.

### 4.2 Módulo Servicios (`ContractedServiceController` / `ContractedServiceService`)
* `GET /services`: Lista servicios con filtros por estado, cliente o responsable.
* `POST /services`: Crea un nuevo servicio vinculado a un cliente. Genera código `SRV-2026-XXX`.
* `PATCH /services/{id}/status`: Cambia estado (`IN_PROGRESS` $\rightarrow$ `READY_FOR_DELIVERY` $\rightarrow$ `DELIVERED`).
* `PATCH /services/{id}/take`: Asigna o reasigna el responsable técnico del servicio.
* `POST /services/{id}/dispatch`: **Despacho formal**: envía correo institucional con los archivos adjuntos y enlace con tracking token, actualizando automáticamente el servicio a `DELIVERED`.

### 4.3 Módulo Entregables (`DeliverableController` / `DeliverableService`)
* `GET /services/{serviceId}/deliverables`: Lista los entregables vinculados al servicio.
* `POST /services/{serviceId}/deliverables`: Registra un nuevo entregable (plano, modelo 3D, expediente) con su URL de Google Drive.
* `PATCH /deliverables/{id}/status`: Actualiza el estado (`PENDING_GENERATION` $\rightarrow$ `IN_REVIEW` $\rightarrow$ `SENT` $\rightarrow$ `SIGNED`).
* `DELETE /deliverables/{id}`: Elimina entregable si aún no ha sido despachado formalmente.

### 4.4 Módulo Despachos y Trazabilidad (`DispatchController` & `TrackingLinkController`)
* `GET /dispatches`: Historial cronológico de todos los despachos con estado de entrega.
* `GET /services/{serviceId}/dispatches`: Despachos de un expediente específico.
* `GET /r/{token}` **(Endpoint Público de Tracking):**
  - Cuando el cliente hace clic en el enlace del correo, el backend registra `first_accessed_at = now()`.
  - Redirige de inmediato al cliente hacia la carpeta real de Google Drive de forma transparente (HTTP 302).

### 4.5 Módulo de Alertas (`AlertsController` / `AlertsService`)
* `GET /alerts`: Evalúa en tiempo real:
  - Servicios vencidos o por vencer en 3 días hábiles.
  - Plazos de respuesta SUNARP próximos a caducar.
  - Entregables pendientes de revisión.

---

## 5. Funcionalidades del Frontend (Next.js 16 + Tailwind CSS)

### 5.1 Visor Embebido Blackboard-Style (`DriveViewerModal`)
* Permite explorar carpetas de Google Drive y previsualizar archivos PDF, planos e imágenes directamente dentro del CRM sin necesidad de abrir pestañas externas ni perder el contexto de trabajo.
* Embebe `https://drive.google.com/embeddedfolderview?id={ID}#grid` y visores nativos de Google Workspace.

### 5.2 Reglas de Negocio Diferenciadas por Tipo de Proyecto
1. **Arquitectura y Construcción:**
   - La entrega de planos y presupuestos se realiza habitualmente en un solo hito. El modal de nuevo servicio preconfigura automáticamente **1 día hábil** de entrega.
   - Remitente oficial por defecto: `proyectos@ainnovaq.com`.
2. **Saneamiento Físico Legal:**
   - Proceso extendido y por etapas ante SUNARP y municipalidades. Preconfigura **15 días hábiles**.
   - Permite despachos parciales de expedientes.
   - Remitente oficial por defecto: `saneamiento@ainnovaq.com` con control de plazo de respuesta externa.

### 5.3 Cargo Formal de Entrega para Impresión A4 (`DispatchReceiptDialog`)
* Genera el documento oficial con membrete corporativo y logotipo en alta resolución de AINNOVAQ (`/ainnnovaqlogof.png`).
* **Identificación Automática:** Si el cliente tiene RUC de 11 dígitos muestra `Razón Social / Entidad: [Nombre]` y `RUC: [Número]`; si es persona particular muestra `Cliente / Titular: [Nombre]` y `DNI: [Número]`.
* Incluye tabla formal con numeración de planos y memorias entregadas, enlace de respaldo en Drive y N° de Control (`DSP-0000X`).
* Estilo `@media print` optimizado para imprimir en **1 sola página A4 blanca y nítida** (sin encabezados de navegador `localhost`, ni barras laterales).

### 5.4 Comunicación Rápida Multicanal
* **Botón directo de WhatsApp:** Con un clic abre WhatsApp Web o App móvil con saludo institucional precargado: `"Hola [Nombre], le saludo de AINNOVAQ."`.
* **Autocompletado de Distritos de Arequipa:** Autocompleta en tiempo real los 31 distritos de la provincia (Cayma, Yanahuara, Cerro Colorado, etc.).

---

## 6. Contrato de Integración: ¿Cómo debe conectarse el Módulo de Proyectos (Gantt)?

Para que el compañero que desarrolla el **Módulo de Proyectos (Diagrama de Gantt)** se integre armónicamente con este sistema sin duplicar la lógica de Google Drive, se establece el siguiente contrato:

### 6.1 Identificador Compartido
El vínculo entre ambos módulos es el **Código de Servicio / Proyecto** (`code`), que sigue el estándar:
`SRV-YYYY-NNN` (ejemplo: `SRV-2026-037`) o el `serviceId` numérico.

### 6.2 Flujo de Trabajo Recomendado

```
[MÓDULO DE PROYECTOS (Gantt)]
   │
   ├─ 1. Inicia proyecto, define fases y tareas en el Gantt.
   ├─ 2. Los proyectistas/arquitectos completan una tarea crítica (ej. "Levantamiento Topográfico").
   ├─ 3. Guarda el archivo resultante en la carpeta oficial de Drive del proyecto.
   │
   ▼
[LLAMADA DE INTEGRACIÓN AL CRM]
   │
   └─ Invoca el endpoint del CRM para registrar el entregable oficial:
      POST /api/services/{serviceId}/deliverables
      Payload:
      {
        "type": "CAD_PLAN",
        "fileName": "Plano_Topografico_U01.dwg",
        "fileUrl": "https://drive.google.com/file/d/1AbC.../view"
      }
   │
   ▼
[MÓDULO CRM (Expediente & Despacho)]
   │
   ├─ 1. El entregable aparece en el Visor Blackboard del CRM y en el Tablero de Expedientes.
   ├─ 2. El área comercial/legal revisa el documento.
   ├─ 3. Se ejecuta el Despacho oficial por correo institucional.
   └─ 4. Se genera el Cargo Formal de Entrega A4 con firma/conformidad.
```

### 6.3 Ejemplo de Solicitud HTTP para Integración (JSON)

#### Para registrar un nuevo entregable desde el Gantt:
```http
POST /api/services/37/deliverables
Content-Type: application/json
Authorization: Bearer <TOKEN_DE_SISTEMA>

{
  "type": "CAD_PLAN",
  "fileName": "Plano_Distribucion_Multifamiliar_A-01.dwg",
  "fileUrl": "https://drive.google.com/file/d/1XyZ987abc/view"
}
```

#### Para consultar el estado actual del servicio y entregables:
```http
GET /api/services/37
Authorization: Bearer <TOKEN_DE_SISTEMA>
```

Respuesta devuelta por el CRM:
```json
{
  "id": 37,
  "code": "SRV-2026-037",
  "serviceName": "Proyecto Arquitectónico Multifamiliar Cayma",
  "status": "READY_FOR_DELIVERY",
  "promisedDate": "2026-10-15",
  "takenByEmail": "arquitecto@ainnovaq.com"
}
```

---

## 7. Conclusión y Recomendación Final para el Equipo

1. **Centralización Documental:** Google Drive debe residir en este módulo CRM porque los documentos son la evidencia legal contractual ante el cliente y los organismos públicos (SUNARP y municipios).
2. **Eficiencia en Proyectos:** El módulo de proyectos queda liberado de gestionar tokens criptográficos de tracking, validaciones SMTP de correos y plantillas de impresión A4, pudiendo concentrarse en la excelencia de sus diagramas de Gantt, dependencias y tiempos de ejecución de obra.
3. **Ecosistema Sólido:** Ambos módulos se complementan perfectamente: el Módulo de Proyectos gestiona **el proceso interno**, y el Módulo CRM gestiona **el cliente, el expediente final y la entrega formal**.
