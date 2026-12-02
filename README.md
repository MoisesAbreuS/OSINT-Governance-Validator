# OSINT Governance Validator

Prototipo funcional del Trabajo de Fin de Máster **«Diseño de un framework de
gobernanza para investigaciones OSINT en entornos corporativos y su validación
mediante un prototipo funcional»** (Universidad Camilo José Cela).

Autor: Moisés Abreu Suero · Director: Dr. Diego Piedrahita Castillo.

## 1. Qué es

Esta aplicación web implementa el framework de gobernanza OSINT propuesto en el
TFM. Antes de autorizar una investigación de inteligencia de fuentes abiertas,
el analista registra sus parámetros (tipo, objetivo, fuente, nivel de riesgo,
tratamiento de datos personales, automatización y base jurídica) y un **motor
de reglas en cascada (R1–R6)** emite un veredicto —*Aprobado*, *Aprobado con
controles* o *No aprobado*— con los controles requeridos y su fundamento
normativo (RGPD, Reglamento de IA de la UE, ISO/IEC 27001 y NIST CSF 2.0). Cada
evaluación queda registrada, es inmutable y auditable, y puede someterse a
supervisión humana y exportarse a PDF.

El objetivo del prototipo no es automatizar la decisión, sino **hacer trazable y
reproducible** el proceso de gobernanza: que toda investigación OSINT quede
documentada con su base jurídica, sus controles y su justificación normativa
antes de ejecutarse.

## 2. Tecnologías concretas

| Capa | Tecnología |
|------|------------|
| Frontend | React 18 + Vite, JavaScript/JSX con comprobación de tipos vía `jsconfig.json` (TypeScript) |
| Estilos / UI | Tailwind CSS + componentes shadcn/ui (Radix UI), iconos lucide-react |
| Estado y formularios | React Hook Form + Zod (validación de esquemas), TanStack Query |
| Exportación PDF | jspdf + html2canvas |
| Backend | Base44 (plataforma gestionada): funciones de servidor sobre runtime **Deno**, a través del SDK `@base44/sdk` |
| Base de datos | Entidades de Base44 (almacén de datos gestionado); en desarrollo local, datos en memoria |
| Autenticación | Base44 Auth (correo/contraseña, MFA y OAuth) |

El **motor de reglas vive en el servidor** (`base44/shared/governanceRules.ts`) y
se importa desde las funciones backend, de modo que la lógica de validación no es
manipulable desde el cliente.

## 3. El motor de validación (R1–R6)

Fuente única de verdad: `base44/shared/governanceRules.ts`. Evaluación en
cascada:

- **R1 — Base jurídica documentada** (RGPD art. 6(1)). Si no existe base
  jurídica, el resultado es *No aprobado* y la cascada se **cortocircuita**
  (R2–R6 no se evalúan).
- **R2 — Datos personales con riesgo alto** (RGPD art. 35). Bloqueante: exige
  EIPD previa → *No aprobado*. Si se activa, prevalece sobre cualquier control.
- **R3 — Datos personales sin riesgo alto** (RGPD art. 6) → *Aprobado con
  controles* (verificación de base jurídica y proporcionalidad).
- **R4 — Análisis automatizado** (Reglamento (UE) 2024/1689, art. 14) →
  *Aprobado con controles* (supervisión humana del análisis).
- **R5 — Riesgo alto sin datos personales** (ISO/IEC 27001:2022 A.5.7; NIST CSF
  2.0) → *Aprobado con controles* (revisión manual de resultados).
- **R6 — Requisitos mínimos verificados** → *Aprobado* (sin controles
  adicionales).

Reglas de precedencia: R1 corta la cascada; si R2 se activa, el resultado global
es *No aprobado* aunque concurran otras reglas; varias reglas de control (R3, R4,
R5) pueden activarse a la vez y acumular sus controles.

## 4. Modelo de datos

Entidades definidas en `base44/entities/`:

- **Investigation** — la investigación OSINT y su evaluación: parámetros de
  entrada, `resultado`, `reglas_aplicadas`, `controles_requeridos`, y campos de
  versionado (`version`, `parent_id`, `is_latest`) que garantizan la
  inmutabilidad: una corrección genera una versión nueva sin sobrescribir la
  anterior.
- **Supervision** — decisión de supervisión humana (`aprobada`, `rechazada`,
  `correcciones_solicitadas`) con supervisor, fecha y comentario.
- **EventoAuditoria** — traza de auditoría. Configurada como **solo-anexado**
  (RLS: `update:false`, `delete:false`): los eventos no se modifican ni se
  borran.
- **ValidationRule** — catálogo de las reglas R1–R6 (código, categoría,
  severidad, resultado, control y fundamento).
- **User** — rol del usuario (`admin` / `user`).

### Funciones de servidor (`base44/functions/`)

- `createInvestigation` — valida los campos en servidor, ignora cualquier
  `resultado`/`reglas`/`controles` enviado por el cliente, ejecuta la cascada,
  persiste la evaluación y registra los eventos de auditoría. Soporta versionado.
- `validateInvestigation` — evaluación en modo previsualización (sin
  persistencia) o persistente respetando la inmutabilidad.
- `registerSupervision` — registra la decisión humana. Un resultado bloqueante
  (*No aprobado*) **no puede aprobarse** por supervisión; solo rechazarse o pedir
  correcciones (con comentario obligatorio).
- `runRegressionTests` — batería de pruebas de regresión del motor (ver §7).
- `seedDemoData` — datos ficticios de demostración (se ejecuta una sola vez).

## 5. Dependencias

Declaradas en `package.json` (instalación con `npm install`). Principales:
`@base44/sdk`, `react`, `react-dom`, `react-router-dom`, `vite`, `tailwindcss`,
componentes `@radix-ui/*`, `react-hook-form`, `zod`, `@tanstack/react-query`,
`jspdf`, `html2canvas`, `lucide-react`, `recharts`, `date-fns`.

El fichero `.npmrc` impone una ventana de seguridad de cadena de suministro
(`min-release-age=7`): no instala versiones publicadas en los últimos 7 días.

## 6. Instrucciones de ejecución

Requisitos: Node.js, el CLI de Base44 y Deno (el backend local corre sobre Deno).

```bash
# 1. Instalar dependencias
npm install
npm install -g base44@latest

# 2. Enlazar y arrancar (backend + frontend juntos)
base44 login    # una vez por máquina
base44 link     # una vez por clon: escribe base44/.app.jsonc (gitignored)
base44 dev      # levanta backend local + frontend
```

Abra la URL que imprime `base44 dev` (normalmente `http://localhost:5173`).

Notas importantes:

- **No ejecute `npm run dev` por su cuenta**: sin `base44 dev` el frontend no
  tiene backend detrás y las llamadas a `/api` fallan.
- En desarrollo local los datos de las entidades son **en memoria** y se borran
  al reiniciar `base44 dev`.
- Las variables `VITE_BASE44_APP_ID`, `VITE_BASE44_FUNCTIONS_VERSION` y
  `VITE_BASE44_APP_BASE_URL` las gestiona el CLI; para el modo *solo frontend
  contra backend alojado* véase `.env.example` y `docs/base44-cli.md`.

El detalle completo del flujo con el CLI de Base44 está en
[`docs/base44-cli.md`](docs/base44-cli.md).

## 7. Pruebas realizadas

La pestaña **Pruebas** del prototipo ejecuta la función `runRegressionTests`:
siete escenarios (E1–E7) que ejercitan **individualmente las seis reglas
R1–R6**, el caso de activación simultánea en que R2 (bloqueante) prevalece sobre
un control (E7) y el cortocircuito de R1 (E4). Para cada escenario se compara el
resultado, las reglas aplicadas y los controles requeridos con los valores
esperados, y se muestra la cobertura de reglas.

Última ejecución documentada: **7/7 conformes, cobertura R1–R6 completa**
(detallado en el Anexo D del TFM). Junto a la corrección funcional, la pestaña
verifica los criterios de trazabilidad, usabilidad y exportabilidad a PDF.

## 8. Seguridad

Este repositorio **no contiene credenciales ni secretos**. El identificador de
la aplicación y los tokens se obtienen en tiempo de ejecución (variables
`VITE_BASE44_*` y el SDK de Base44); el puntero local a la app
(`base44/.app.jsonc`) y cualquier `.env` están excluidos por `.gitignore`.

---

Prototipo desarrollado con fines académicos para el TFM indicado. Marco
académico v2.0 — evaluación automatizada de gobernanza, no constituye garantía
ni asesoramiento jurídico.
