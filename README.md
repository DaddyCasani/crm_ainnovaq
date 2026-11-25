# crm_ainnovaq

Sistema web CRM para la gestión del historial de clientes, seguimiento de servicios prediales, entregables y despacho documental automatizado para **AINNOVAQ GRUPO CORPORATIVO S.A.C.**

## Stack Tecnológico

- **Backend:** Java 21 / Spring Boot 4.1.1 (Spring Modulith, Spring Security + JWT, Spring Data JPA, Flyway, Spring Mail)
- **Frontend:** Next.js 16.3.8, React 19.2.8, TypeScript, Tailwind CSS v4, TanStack Query v5
- **Base de Datos:** PostgreSQL 17 (Docker)
- **Integraciones:** Google Drive API (Service Account), SMTP institucional y notificación por WhatsApp

## Estructura de Ramas

- `main`: Versión estable / final del sistema.
- `Dev`: Rama de desarrollo y nuevos avances.

## Requisitos Locales

1. Copiar `.env.example` a `.env` en la raíz y configurar las credenciales de PostgreSQL, JWT y SMTP.
2. Copiar `frontend/.env.example` a `frontend/.env.local` y configurar las variables del frontend.
3. Colocar `google-service-account.json` localmente (ignorado por Git).
4. Levantar PostgreSQL:
   ```bash
   docker compose up -d
   ```
5. Ejecutar el backend:
   ```bash
   set -a && source .env && set +a && ./mvnw spring-boot:run
   ```
6. Ejecutar el frontend:
   ```bash
   cd frontend && pnpm dev
   ```
