# Ficha Técnica Oficial del Stack Tecnológico: Frontend y Backend
**Sistema CRM & Expediente Digital — AINNOVAQ**  
*Documento de Arquitectura, Especificación de Tecnologías y Guía para Sustentación (SENATI / Jurado)*

---

## 1. Aclaración Importante: ¿Por qué en el plan decía "React JS con Vite" y en el código figura "Next.js con TypeScript"?

Si tu anteproyecto o plan de trabajo de SENATI indicaba **"React JS con Vite"**, **NO HAY NINGÚN ERROR NI CONTRADICCIÓN**. En el mundo del software profesional, lo que se implementó es una **evolución y mejora de estándar de la misma tecnología**:

1. **Next.js ES React:**  
   Next.js no es un reemplazo de React ni otro lenguaje diferente. Es literalmente el **framework oficial de producción para React**, recomendado explícitamente por el equipo de Meta/React en su documentación oficial ([react.dev](https://react.dev)). Todo el código visual (`src/features/...`, componentes, hooks como `useState`, `useEffect`) es **código React puro (versión 19)**.

2. **TypeScript ES JavaScript:**  
   TypeScript no es un lenguaje ajeno: es **JavaScript con tipado estático (superconjunto)**. Al compilarse, se traduce a JavaScript estándar que ejecuta cualquier navegador. Usar TypeScript sobre React es la mejor práctica de la industria para evitar fallos en tiempo de ejecución.

3. **Vite vs Next.js (Turbopack):**  
   Vite es un empaquetador para aplicaciones sencillas (SPA). Next.js incluye su propio motor equivalente llamado **Turbopack** (desarrollado por los creadores de Webpack), que ofrece la misma velocidad de carga instantánea (HMR) pero añadiendo optimización de servidores, rutas automáticas y mayor seguridad para aplicaciones empresariales.

> 💡 **Cómo justificarlo ante el profesor o jurado de SENATI:**  
> *"Profesor / Jurado, el frontend está desarrollado sobre la librería **React (versión 19)** tal como se propuso. Para llevarlo a un nivel empresarial y cumplir con los estándares de seguridad y rendimiento de la empresa AINNOVAQ, se utilizó el framework de producción **Next.js** y se incorporó **TypeScript**, lo cual garantiza tipado estricto, cero errores de tipado en runtime y una estructura modular escalable."*

---

## 2. Stack Tecnológico del FRONTEND

| Capa / Módulo | Tecnología Utilizada | Versión | Propósito en el Proyecto |
| :--- | :--- | :--- | :--- |
| **Librería de UI** | **React** | `19.2.8` | Biblioteca base para la creación de componentes declarativos, gestión de estado y renderizado de vistas. |
| **Framework Web** | **Next.js** | `16.3.8` | Framework empresarial de React con arquitectura App Router (`src/app/`), enrutamiento automático y motor de compilación Turbopack. |
| **Lenguaje de Programación** | **TypeScript** | `^5.x` | Superconjunto tipado de JavaScript que garantiza robustez en contratos de datos, autocompletado y detección temprana de errores. |
| **Estilos y Maquetación** | **Tailwind CSS** | `^4.0` | Framework CSS utilitario moderno para diseño responsivo, temas claro/oscuro y estética visual limpia. |
| **Componentes Accesibles** | **Shadcn UI + Radix UI** | `^1.6` / `^4.2` | Componentes de interfaz sin dependencias pesadas (modales, diálogos, selectores, pestañas, acordeones) con accesibilidad WAI-ARIA. |
| **Consumo de API y Caché** | **TanStack React Query** | `^5.104` | Gestión de peticiones asíncronas HTTP, reintentos automáticos, sincronización en segundo plano e invalidación de caché. |
| **Iconografía** | **Lucide React** | `^1.52` | Conjunto consistente de más de 1,000 iconos vectoriales SVG para acciones, estados y canales de contacto. |
| **Testing y Pruebas Unitarias**| **Vitest** | `^5.0.3` | Suite de pruebas unitarias ultrarrápida compatible con ESM y React (15 suites con 153 pruebas unitarias pasando). |
| **Gestor de Paquetes** | **pnpm / npm** | `12.x / 10.x` | Gestor de dependencias rápido y determinista con soporte para workspaces. |

### Estructura de Directorios del Frontend (`frontend/src`):
* `app/`: Rutas de la aplicación web (Dashboard, Clientes, Servicios, Despachos, Entregables, Alertas, Login).
* `components/`: Componentes globales reutilizables (Botones, Badges, Tablas, Navegación lateral, Barra superior).
* `features/`: Módulos de negocio desacoplados (`customers`, `services`, `deliverables`, `dispatches`, `alerts`, `google`, `users`).
* `lib/`: Clientes de red (`api.ts`), tipos compartidos de TypeScript (`types.ts`), funciones utilitarias (`utils.ts`).

---

## 3. Stack Tecnológico del BACKEND

| Capa / Módulo | Tecnología Utilizada | Versión | Propósito en el Proyecto |
| :--- | :--- | :--- | :--- |
| **Lenguaje de Programación** | **Java** | `21 LTS / 25` | Lenguaje orientado a objetos robusto y tipado para la lógica de negocio y servicios transaccionales. |
| **Framework Empresarial** | **Spring Boot** | `4.1.1` (Spring 7) | Framework líder para construcción de microservicios y APIs REST empresariales autónomas con servidor Tomcat embebido. |
| **Arquitectura de Software** | **Spring Modulith** | `2.1.1` | Módulo de arquitectura guiada por el dominio (DDD) que garantiza desacoplamiento modular entre clientes, servicios y despachos. |
| **Capa de Persistencia (ORM)**| **Spring Data JPA / Hibernate**| `7.x` | Mapeo objeto-relacional automático, repositorios transaccionales, consultas JPQL y paginación. |
| **Base de Datos** | **PostgreSQL** | `16 / 17 Alpine` | Motor de base de datos relacional robusto, transaccional ACID, con soporte nativo para JSONB, índices y llaves foráneas. |
| **Control de Versiones BD** | **Flyway Database Migration**| `12.4` | Versionamiento y migración automática de scripts SQL (V1 a V15) que se ejecutan al iniciar el servidor. |
| **Seguridad y Cifrado** | **Spring Security + JJWT** | `0.12.6` | Control de acceso basado en roles (`ADMIN`, `EMPLOYEE`), autenticación sin estado mediante tokens JWT y cifrado de contraseñas con **BCrypt**. |
| **Validación de Datos** | **Jakarta Validation (Hibernate Validator)** | Oficial | Validación declarativa de entradas (`@NotNull`, `@NotBlank`, `@Size`, `@Pattern`) en controladores DTO. |
| **Servicio de Correos** | **Spring Boot Starter Mail** | `JavaMailSender` | Envío formal de despachos de proyectos con plantillas HTML y enlaces institucionales cifrados. |
| **Documentación de API** | **SpringDoc OpenAPI / Swagger UI** | `3.1.1` | Generación automática de especificación OpenAPI y consola interactiva de prueba de endpoints en `/swagger-ui.html`. |
| **Reducción de Boilerplate** | **Project Lombok** | Oficial | Generación automática en compilación de getters, setters, constructores y builders mediante anotaciones. |
| **Gestor de Construcción** | **Apache Maven** | `3.9+` | Herramienta de compilación, gestión de dependencias y empaquetado JAR (`pom.xml` y Maven Wrapper `./mvnw`). |

---

## 4. Integraciones en la Nube y Servicios Externos

1. **Google Cloud Platform (Google Drive API v3):**
   * Cuenta de servicio institucional autenticada con credenciales RSA (`google-service-account.json`).
   * Creación automática de la estructura de carpetas institucionales del expediente (`Sede Cercado / [Distrito] / [Cliente]`).
   * Visor de planos y memorias embebido en la plataforma con soporte estilo Blackboard.
2. **Google Picker API:**
   * Selector nativo de archivos en la nube para vincular planos CAD, memorias SUNARP y licencias municipales sin saturar el almacenamiento local.
3. **Servidor SMTP Institucional:**
   * Canal seguro con cifrado STARTTLS (puerto 587) para el envío formal de despachos a clientes y mesas de partes de municipalidades.
4. **Pasarela de WhatsApp:**
   * Enlaces dinámicos `wa.me/51...` con codificación URL de plantillas de texto para atención directa al cliente.

---

## 5. Puertos y Direcciones Locales de Ejecución

* **Frontend Web (Next.js):** [http://localhost:3000](http://localhost:3000)
* **Backend API (Spring Boot):** [http://localhost:8080](http://localhost:8080)
* **Documentación Swagger / OpenAPI:** [http://localhost:8080/swagger-ui.html](http://localhost:8080/swagger-ui.html)
* **Base de Datos PostgreSQL (Docker):** `localhost:5433` (mapeado a puerto interno `5432` con usuario `innovaq_user` y BD `crm_ainnovaq`).

---

## 6. Opciones para Actualizar tu Documento de SENATI

Dependiendo de cómo te lo pida tu asesor o profesor, tienes dos caminos sencillos:

### Opción A (Recomendada: Actualizar el documento al stack real moderno):
En el capítulo de **"Tecnologías y Herramientas Utilizadas"**, coloca:
* **Frontend:** *React 19 desarrollado con TypeScript utilizando el framework Next.js 16 y Tailwind CSS.*
* **Backend:** *Java 21 con el framework Spring Boot 4, Spring Security (JWT) y Spring Data JPA.*
* **Base de Datos:** *PostgreSQL 17 gestionado mediante Flyway Migrations en contenedor Docker.*

### Opción B (Si tu profesor te exige que figure la palabra React):
Puedes redactarlo así:
> *"El frontend fue construido íntegramente con la librería **React JS** (versión 19), complementada con **TypeScript** y el framework **Next.js** para dotar al sistema de enrutamiento optimizado y componentes visuales reutilizables con **Tailwind CSS**."*
