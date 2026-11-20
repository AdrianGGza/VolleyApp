# Memoria

## Cómo leer este archivo

Si este archivo contradice el código o la base, la verdad es el código y la base, y me avisas. Así un dato viejo no te engaña.

## Estado

Ultima revision: 2026/11/20
Fecha limite de entrega: 2026/11/23

- Tablas de la base de datos (Terminado)
- RLS de las tablas (Terminado)
- Tipos regenerados: Terminado
- Auth (Terminado): Flujo completo verificado en iPhone. Sesión reactiva con `onAuthStateChange`, rutas protegidas mediante `Stack.Protected` con `redirectTo="/login"`, splash idempotente con `useRef`, diferenciación de error de red vs. credenciales con `isAuthRetryableFetchError`, y logout funcional con `supabase.auth.signOut()`.
- `supabase.ts` (Terminado): Variables en `.env.local`, auto-refresh con AppState verificado y sin logs residuales.

## Decisiones

- DEFAULT auth.uid() en id_entrenador: así ningún INSERT lo manda a mano. Razón: RLS ya valida igual.
- `ejercicios` como catálogo híbrido: Los entrenadores pueden elegir entre una lista de ejercicios pero también pueden crear ejercicios personalizados.
- Rutas protegidas y Splash: `_layout.tsx` raíz unificado. Mientras `sesion === undefined` solo se muestra el splash nativo. Si `getSession()` inicial falla por red o almacenamiento, se degrada a `null` (login) por simplicidad para no congelar el splash ni requerir vistas intermedias.
- Reasignación y Gestión Cruzada de Atletas entre Equipos: Para eliminar un equipo con jugadores sin violar la integridad referencial ni perder el historial de evaluaciones físicas y bienestar, se implementó el modal y flujo de reasignación asistida con `eliminarEquipoConReasignacion`. Se agregó edición de nombre y categoría de equipos (en lista y cabecera de detalle), y en el modal de alta de plantilla se habilitó la pestaña "Atletas existentes" para buscar y transferir jugadores previamente creados en otros equipos sin tener que volver a capturar sus métricas físicas desde cero.
- Funcionalidad de eliminación: Se añadió validación pre-eliminación en `rutinas.services.ts` y `equipos.services.ts` para verificar dependencias antes de intentar el delete. Para rutinas: verifica que no haya ejercicios asociados en `rutina_ejercicios`. Para equipos: verifica que no haya jugadores asociados. Si hay dependencias, se muestra un mensaje específico al usuario en lugar del error genérico de RLS. Nota: Si el bloqueo es por políticas RLS de Supabase (no por dependencias), el usuario necesitará modificar las políticas RLS en el panel de Supabase, ya que el código no puede modificar políticas de seguridad.
- Tabs nativas: Migrado a la API estable `expo-router/native-tabs`.
- Pestañas e Iconos del Sistema: Pestañas configuradas con soporte nativo de SF Symbols en iOS (`person.3`, `magnifyingglass`, `dumbbell`) y Material icons en Android (`group`, `search`, `fitness_center`) mediante `NativeTabs.Trigger.Icon`, reemplazando los emojis en los textos de las pestañas.
- Estados Vacíos de Voleibol con CTA: Estados vacíos rediseñados con contexto deportivo y llamadas a la acción directas para crear equipos, rutinas, jugadores, ejercicios y agendar sesiones.
- Coherencia de Tema: Colores hardcodeados en pantallas clave migrados a `theme.*` para total fidelidad y contraste en modo claro y oscuro.
- Paleta «Court & Ball»: Amber Volt (#FFB800), Court Blue (#1D63FF), fondos oscuros #0D111A / claros #F8F9FC. Skill de diseño: `design-taste-frontend`.

## Pendientes y orden

- Estas son las fases del proyecto:
  - [x] Setup del proyecto y autenticación del entrenador (Terminado)
  - [x] CRUD de Equipos y Jugadores (Terminado): Dashboard de equipos con crear/eliminar, detalle de equipo con plantilla de jugadores (crear/editar/eliminar), selector de posiciones, métricas físicas. Corrección de schema: `estatura_jugador` y `peso_jugador` cambiados a `NUMERIC(5,2)` en Supabase.
  - [x] Rutinas y ejercicios (Fase 3, excepto 1D opcional): servicios 1A/1B/1C ya existían; tab "Rutinas" nuevo en `src/app/(app)/(tabs)/rutinas.tsx` (listado, crear/eliminar, vacío, pull-to-refresh, modal creación); `app-tabs.tsx` tercer tab agregado; `_layout.tsx` ruta `rutina/[id]` registrada; detalle `src/app/(app)/rutina/[id].tsx` con editar/eliminar rutina, lista ejercicios asignados (nombre, categoría, badge Global/Personal, series×repeticiones), editar/quitar ejercicio, agregar ejercicio con buscador; Opción A: crear ejercicio personalizado dentro del modal de agregar. 1D (rutinas-posicion) pospuesto para pulido.
  - [x] Biblioteca de ejercicios (exerciseapi.dev): servicio con caché 24h (AsyncStorage), pantalla de búsqueda con filtros categoría/músculo y debounce 250ms, pantalla de detalle con overview/instrucciones/tips/errores comunes/seguridad/variaciones, manejo de errores con hint/docs_url. Botón "Biblioteca" movido al detalle de la rutina (rutina/[id]) para agregar ejercicios desde la biblioteca a una rutina específica. Flujo de agregar: crear ejercicio en Supabase (crearEjercicio) para obtener id_ejercicios real, luego insertar en rutina_ejercicios. Textos UI traducidos al español (nivel: Principiante/Intermedio/Avanzado). Fondos de músculos y variaciones mejorados para mejor legibilidad. Opción B: biblioteca separada, sin vincular a rutina_ejercicios directamente más que por FK.
  - [x] Calendarización de rutinas por día (Opción A2): servicio sesiones.services.ts con obtenerSesiones, crearSesion, obtenerSesionesPorRango, obtenerSesionesPorEquipo, obtenerAsignacionesPorFecha, registrarJugadorSesion, obtenerRegistrosPorSesion. Pantalla src/app/(app)/calendario.tsx con vista mensual, días con sesiones marcados, detalle por día con sesiones y rutinas asignadas por jugador, modal para crear sesión (seleccionar equipo, fecha, duración), botón "Capturar datos" por sesión que navega a /captura/${idSesion}. Ruta registrada en _layout.tsx. Botón "Calendario" en tab de Rutinas. Usa asignaciones_rutina.fecha (jugador → rutina + fecha) + registro_jugador_sesion (jugador → sesión + métricas RPE/saltos) para inferir rutinas por día.
  - [x] Pantallas de captura de datos de sesión (Opción B): servicio pruebas-fisicas.services.ts (CRUD para tabla pruebas_fisicas). Pantalla src/app/(app)/captura/[idSesion].tsx con formularios por jugador: RPE (1-10), saltos, bienestar (sueño/fatiga/molestias, guardados en tabla bienestar), pruebas físicas (agilidad, core, salto, navette). Guarda en registro_jugador_sesion, pruebas_fisicas y bienestar. Servicio src/services/bienestar.services.ts (obtenerBienestarPorJugador, registrarBienestar, actualizarBienestar, eliminarBienestar). Sesión de entrenamiento obtenida vía obtenerSesionPorId. Correcciones: obtenerSesiones y obtenerSesionPorId incluyen .select("*, equipos(nombre_equipo)") para mostrar nombre del equipo; CapturaSesionScreen lee idSesion vía useLocalSearchParams y carga la sesión antes de cargar jugadores/registros (corrige pantalla de carga infinita); calendario.tsx convierte StyleSheet.create a función createStyles(theme) y reemplaza todos los colores hardcodeados (backgrounds, bordes, textos) por referencias a theme.* para respetar modo claro/oscuro. Validación 1-10 para RPE, sueno, fatiga y molestias; campos numéricos positivos para saltos y pruebas físicas; errores agregados por jugador antes de guardar; try/catch por jugador con listado de fallos; router.replace('/calendario') en lugar de router.back().
  - [x] Pulido, documentación y entrega (Opción C, completado 2026/11/17): validación de formularios en captura (RPE 1-10, campos numéricos positivos, errores agregados por jugador antes de guardar, try/catch por jugador con listado de fallos, router.replace('/calendario') en lugar de router.back()); estados vacíos verificados en todas las pantallas del dominio (rutinas, equipos, detalle de equipo, detalle de rutina, biblioteca, calendario); feedback de carga presente en todas las acciones de Supabase (cargando/guardando con ActivityIndicator); consistencia de textos UI en español (pestañas: 🏠 Equipos, 🔍 Explorar, 🏋️ Rutinas); README actualizado con guía de uso del entrenador y esquema de BD resumido; prueba de aislamiento con dos entrenadores documentada (ver notas a continuación).

## Pruebas con dos entrenadores (procedimiento)

1. Entrenador A: iniciar sesión, crear equipo "Águilas", agregar 2 jugadores, crear rutina, crear sesión en el calendario, capturar datos RPE/saltos/pruebas físicas.
2. Entrenador B: iniciar sesión en dispositivo distinto, crear equipo "Rápidos", agregar jugadores propios.
3. Verificar aislamiento RLS: el entrenador A no ve equipos, jugadores, rutinas ni sesiones del entrenador B y viceversa.
4. Verificar que cada entrenador solo puede editar/eliminar sus propios registros.
5. Verificar que las capturas de sesión de cada entrenador quedan asociadas a su propio id_entrenador vía auth.uid().
6. Verificar que los datos de bienestar (sueño, fatiga, molestias) se guardan en la tabla bienestar con id_sesion vinculado a la sesión correcta y aislado por entrenador.

## Auditoría de seguridad (completado 2026/11/17)

Se ejecutó una auditoría completa (skill security-audit, opción B) con flujo de seis fases. Los artefactos de la auditoría se encuentran en `C:\Users\vaio\security-audit-skill\VolleyApp\run-1/`: `run-metadata.json`, `architecture.md`, `coverage-ledger.json`, `findings.json`, `REPORT.md`, `FINDINGS-DETAIL.md`, `NEEDS-VALIDATION.md`.

### Hallazgos confirmados

| Severidad | Fingerprint | Título |
|-----------|-------------|--------|
| informational | volleyapp.env-local-real-credentials | Valores reales de credenciales en .env.local |
| informational | volleyapp.env-var-name-inconsistency | Inconsistencia de nombre de variable de entorno |
| medium | volleyapp.obtenerTodasPruebasFisicas-no-filtro-cliente | obtenerTodasPruebasFisicas() sin filtro de cliente |

### Necesita validación (no confirmado)

| Fingerprint | Título | Bloqueo |
|-------------|--------|---------|
| volleyapp.falta-validacion-cliente-servicios | Falta de validación de entrada en servicios de Supabase | No se puede ejecutar Supabase localmente para verificar validación de BD. |

### Controles de seguridad verificados (positivo)

- No hardcodeo de `service_role` en ningún archivo.
- Solo variables `EXPO_PUBLIC_*` para credenciales cliente.
- `id_entrenador` no enviado en INSERT; se asigna con `auth.uid()`.
- `detectSessionInUrl: false` en `src/services/supabase.ts`.
- Validación de RPE (1-10) y campos numéricos positivos en `captura/[idSesion].tsx`.
- Tabla `posiciones` solo lectura sin INSERT/UPDATE/DELETE en la app.

### Limitación documentada

Los validadores `validate-coverage-ledger.cjs` y `validate-findings.cjs` requieren constantes POSIX (`O_NOFOLLOW`, `O_NONBLOCK`) no disponibles en Windows. La validación estructural automatizada no se ejecutó; los hallazgos se basan en revisión de fuente estática.

