# Módulo Customers — resumen de los 5 endpoints

## 1. `POST /customers` — crear cliente
- **Qué hace:** crea un nuevo registro de cliente.
- **Qué valida:**
  - Campos obligatorios: `documentType`, `documentNumber`, `legalName`, `originChannel`.
  - `documentNumber` debe tener el formato correcto según `documentType` (DNI = 8 dígitos, RUC = 11 dígitos, CE = 9-12 alfanumérico) — validación cruzada vía `@ValidDocumentNumber`.
  - `primaryEmail`, si se manda, debe tener formato de correo válido.
  - `documentNumber` debe ser único en toda la tabla.
- **Errores posibles:** `400` (formato de documento inválido o falta un campo obligatorio), `409` (ya existe un cliente con ese `documentNumber`).
- **Éxito:** `201 Created` + el cliente completo (incluye `id`, `active: true`, `createdAt`/`updatedAt` generados por el servidor).

## 2. `GET /customers` — listar clientes
- **Qué hace:** devuelve todos los clientes, o filtrados por estado.
- **Qué valida:** el parámetro opcional `?active=true/false` debe ser un booleano real si se manda.
- **Errores posibles:** `400` (si `active` trae un valor que no es `true`/`false`).
- **Éxito:** `200 OK` + array (vacío si no hay clientes que cumplan el filtro).

## 3. `GET /customers/{id}` — obtener un cliente puntual
- **Qué hace:** devuelve un cliente por su id.
- **Qué valida:** que el `id` exista en la base de datos.
- **Errores posibles:** `404` (no existe un cliente con ese id) — nunca un `500` ni un stack trace.
- **Éxito:** `200 OK` + el cliente completo.

## 4. `PATCH /customers/{id}` — editar datos del cliente
- **Qué hace:** actualización **parcial**: solo modifica los campos que vienen en el body; un campo ausente o `null` significa "no lo toques", no "bórralo".
- **Qué valida:**
  - Si viene un nuevo `documentNumber`: formato correcto según `documentType` vigente (el del request si cambia, si no el que ya tiene el cliente) + que no choque con el de **otro** cliente (se excluye al propio registro del chequeo de duplicado).
  - `legalName`, si viene, no puede quedar vacío después de `trim()` (se le aplica `trim()` automáticamente antes de guardar).
  - `primaryEmail`, si viene, no puede ser un string vacío (`""`); si trae texto, debe tener formato de correo válido.
- **Errores posibles:** `404` (id no existe), `400` (formato de documento inválido, `legalName` vacío, `primaryEmail` vacío o mal formado), `409` (el nuevo `documentNumber` ya pertenece a otro cliente).
- **Éxito:** `200 OK` + el cliente actualizado, con `updatedAt` refrescado automáticamente por Hibernate.

## 5. `PATCH /customers/{id}/status` — activar/desactivar
- **Qué hace:** cambia el campo `active` del cliente. Es un endpoint separado del `PATCH` general porque representa una **acción de negocio** (activar/desactivar), no una edición de datos — a futuro puede necesitar un permiso distinto al de editar campos.
- **Qué valida:** que el campo `active` venga presente (`Boolean` + `@NotNull`, no booleano primitivo, para que un campo faltante dé un error claro en vez de uno de deserialización).
- **Comportamiento especial:** es **idempotente** — si el cliente ya está en el estado pedido, responde `200 OK` sin ejecutar ningún `UPDATE` en la base de datos (decisión tomada a propósito, no es un bug).
- **Errores posibles:** `404` (id no existe), `400` (falta el campo `active`).
- **Éxito:** `200 OK` + el cliente con el nuevo estado.

---

## Decisiones de diseño transversales (aplican a los 5)
- Nunca se expone la entidad `Customer` directamente — todo pasa por DTOs (`CreateCustomerRequest`, `UpdateCustomerRequest`, `ChangeStatusRequest`, `CustomerResponse`).
- Los errores de negocio nunca exponen trazas internas (`server.error.include-stacktrace: never` — corregido tras encontrar que Boot 4 renombró esa propiedad).
- La regla de formato de documento (`DocumentNumberFormat`) vive en un solo lugar, reutilizada en creación y actualización.
- `createdAt`/`updatedAt` son responsabilidad exclusiva de Hibernate (`@CreationTimestamp`/`@UpdateTimestamp`); el código de negocio nunca los toca.
- El manejo de errores hoy es con `ResponseStatusException` directo en el servicio — funcional, pero el `@ControllerAdvice` centralizado queda pendiente para más adelante.
