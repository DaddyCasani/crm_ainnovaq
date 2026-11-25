# Plan Completo Actualizado — CRM AINNOVAQ

> Última actualización: después del Día 19. Incluye todo lo decidido en la
> conversación: UI de entregables, panel de alertas, usuarios, pipeline
> visual, timeline, trazabilidad de despacho, Google Picker, WhatsApp.

---

## Ya construido (Días 1-19)

**Backend (Spring Boot 4.1.1):** 7 módulos completos — customers,
contacthistory, contractedservices, deliverables, dispatches, auth, audit.
JWT, máquina de estados simple, transacciones, calculadora de días hábiles,
auditoría en Customer, paginación, Swagger, endpoints `at-risk`.

**Frontend (Next.js + shadcn):** AppShell responsive, login + JWT + guard
de sesión, 3 tablas conectadas, ficha de cliente completa (Datos, Historial,
Servicios con despacho, Auditoría), modal de entregables, panel de alertas
en la campanita.

---

## Pendiente — backend

| Día | Qué se construye | Por qué |
|---|---|---|
| 20 | Módulo `users`: `GET /users` (con búsqueda + paginación), `POST /users`, `PATCH /users/{id}/status` (baja/reactivación, nunca DELETE) | Hoy `auth` solo tiene login; falta gestión real de personal |
| 20 | Campo `takenByUserId` (nullable) en `ContractedService` + endpoint `PATCH /services/{id}/take` | Resuelve "nadie asignó, nadie tomó" sin forzar asignación rígida |
| 21 | `status` propio en `Deliverable` (enum: PENDING_GENERATION, IN_REVIEW, SENT, SIGNED) + `PATCH /deliverables/{id}/status` | Base del pipeline visual |
| 21 | Token de trazabilidad: columna `trackingToken` (UUID) en `Dispatch` + endpoint público `GET /r/{token}` (sin JWT) que registra `firstAccessedAt` y redirige al Drive real | Confirmación de recepción real, no solo "se envió" |
| 22 | Extender `BusinessDayCalculator` / `at-risk`: alerta por plazo de un `Dispatch` específico (no solo del servicio completo) | Para trámites SUNARP con plazo de respuesta propio |

## Pendiente — frontend

| Día | Qué se construye | Por qué |
|---|---|---|
| 23 | Página `/usuarios`: tarjetas de conteo por rol (igual al diseño de tu compañero), buscador, tabla con acciones (dar de baja/reactivar) | Panel admin que pediste |
| 23 | Botón "Tomar este servicio" en la ficha + vista para la arquitecta de servicios `READY_FOR_DELIVERY` sin tomar | Resuelve el "se le olvida pedirle a alguien" |
| 24 | Pipeline visual (Kanban simple, sin drag-and-drop real: columnas + botón "mover etapa") para entregables, usando el nuevo `status` | El punto que más "se ve complejo" por el esfuerzo que realmente cuesta |
| 24 | Timeline cronológico en la ficha de cliente, combinando ContactHistory + ContractedService + Dispatch en una sola línea de tiempo | Casi gratis — solo combina datos que ya existen |
| 25 | Google Picker API en el modal de entregables (reemplaza pegar el link a mano) | Más intuitivo, sin que tú cargues con storage de archivos |
| 25 | Botón "Compartir por WhatsApp" (link `wa.me` con mensaje prellenado) en el despacho | Cubre lo que pediste sin la complejidad de la API oficial de WhatsApp Business |
| 26 | Modo oscuro (`next-themes`) + dashboard con datos reales (ya maquetado desde el Día 16) | Pulido final, barato |

---

## Regla para mantener el ritmo de "2 en 2"

Cada prompt de Cursor puede pedir 2 piezas relacionadas del mismo día de la
tabla (ej. Día 20 = módulo users + campo takenByUserId, son del mismo día
porque ambos tocan ContractedService/auth). No mezcles piezas de días
distintos en un mismo prompt — eso es lo que mantiene cada sesión
revisable y explicable después, aunque el repaso profundo lo hagas en tus
tiempos libres.

## Qué NO se repite en el documento de SENATI como "pendiente" si el tiempo se acaba

Si llegas al límite de tiempo antes de completar todo, el orden de
prioridad para sacrificar (de lo más prescindible a lo menos) es:
WhatsApp > modo oscuro > Google Picker > alertas por dispatch específico
> pipeline visual. Timeline y trazabilidad de recepción son las dos que
menos deberías sacrificar — son las de mayor impacto por menor costo.
