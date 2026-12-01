# VolleyApp

Aplicación móvil para que un entrenador de voleibol administre sus equipos, jugadores, rutinas y sesiones de entrenamiento desde el teléfono.

Proyecto individual de la materia de Aplicaciones Móviles (Ingeniería en Tecnologías de Software, FIME - UANL).

## ¿Qué problema atiende?

El seguimiento diario de un equipo (listas de jugadores, rutinas, calendario de prácticas y registros físicos) suele quedar repartido entre hojas de cálculo, notas y mensajes. VolleyApp concentra esa información en una sola aplicación organizada por entrenador: cada usuario autenticado solo consulta y modifica sus propios registros.

## Funcionalidades implementadas

- **Autenticación:** inicio de sesión con correo y contraseña mediante Supabase Auth, con persistencia de sesión en `AsyncStorage` y rutas protegidas en Expo Router.
- **Equipos:** listado, creación, edición y eliminación de equipos. Si un equipo tiene jugadores asignados, permite reasignarlos a otro equipo antes de eliminarlo.
- **Jugadores:** registro, edición, reasignación entre equipos y eliminación de jugadores con nombre, edad, estatura, peso y posición de voleibol.
- **Rutinas:** creación, edición y eliminación de rutinas, así como gestión de los ejercicios incluidos (series, repeticiones y orden).
- **Ejercicios y catálogo externo:** uso de ejercicios propios o globales almacenados en Supabase, más búsqueda y consulta de detalle desde la API de `exerciseapi.dev` (con caché local de 24 horas en `AsyncStorage` y filtros por categoría y músculo).
- **Calendario de sesiones:** vista mensual para crear sesiones por equipo y fecha (con duración opcional) y revisar las sesiones y rutinas asignadas en un día.
- **Captura de datos por sesión:** registro por jugador de RPE (1–10), saltos, bienestar (sueño, fatiga/estrés y molestias musculares) y pruebas físicas (agilidad, core, salto y navette).

> **Nota sobre el estado actual:** la pestaña **Explorar** conserva contenido base de la plantilla de Expo junto con el botón de **Cerrar sesión**. El esquema de base de datos también contempla tablas como `partidos`, `estadisticas_partido`, `asistencias` y `rutinas_posicion` que aún no tienen pantallas implementadas en la app.

## Stack tecnológico

- **Cliente móvil:** React Native `0.88.1`, Expo `~58.0.0`, Expo Router `~58.0.28`, React `19.3.0`, TypeScript `~6.0.3`.
- **Backend y base de datos:** Supabase (`@supabase/supabase-js` con PostgreSQL, Auth y Row Level Security).
- **API externa:** `exerciseapi.dev` para consulta de catálogo de ejercicios.

## Estructura del proyecto

```text
src/
├── app/
│   ├── (auth)/              # Pantalla de inicio de sesión
│   └── (app)/
│       ├── (tabs)/          # Pestañas principales: Equipos, Explorar y Rutinas
│       ├── equipo/[id].tsx  # Detalle del equipo y gestión de jugadores
│       ├── rutina/[id].tsx  # Detalle de rutina y ejercicios asignados
│       ├── ejercicios.tsx   # Búsqueda en catálogo externo de ejercicios
│       ├── ejercicio/[id].tsx
│       ├── calendario.tsx   # Calendario mensual y creación de sesiones
│       └── captura/[idSesion].tsx # Captura de métricas por jugador en una sesión
├── components/              # Componentes reutilizables (tabs, tarjetas, skeletons, tema)
├── constants/               # Colores y espaciados del tema
├── hooks/                   # Hooks de esquema de color y tema
├── services/                # Cliente de Supabase y servicios por entidad
└── types/                   # Tipos generados desde Supabase y tipos de exerciseapi.dev
```

## Base de datos y seguridad

La base de datos está en PostgreSQL con nombres en `snake_case` y tipos generados en `src/types/database.types.ts`.

Tablas principales utilizadas por los servicios de la app:

| Tabla | Uso |
|-------|-----|
| `entrenadores` | Perfil del entrenador autenticado |
| `equipos` | Equipos ligados al entrenador (`id_entrenador`) |
| `jugadores` | Plantilla de jugadores asociada a `equipos` |
| `posiciones` | Catálogo de posiciones de voleibol (solo lectura) |
| `rutinas` | Rutinas del entrenador (`id_entrenador`) |
| `ejercicios` | Ejercicios globales (`id_entrenador` NULL, solo lectura) y propios |
| `rutina_ejercicios` | Ejercicios asignados a cada rutina (series, repeticiones, orden) |
| `sesiones_entrenamiento` | Sesiones programadas por equipo y fecha |
| `asignaciones_rutina` | Rutinas asignadas a jugadores por fecha |
| `registro_jugador_sesion` | RPE y saltos registrados por jugador y sesión |
| `bienestar` | Registros de sueño, estrés/fatiga y DOMS por jugador |
| `pruebas_fisicas` | Mediciones de agilidad, core, salto y navette por jugador |

El acceso a los datos se controla mediante **Row Level Security (RLS)** en Supabase: las tablas raíz (`equipos`, `rutinas` y `ejercicios` propios) se asocian al usuario autenticado mediante `auth.uid()` asignado en la base de datos, y las tablas hijas heredan el control por clave foránea.

## Variables de entorno

Crea un archivo `.env.local` en la raíz del proyecto (ignorado por Git) con las siguientes variables públicas de Expo:

```env
EXPO_PUBLIC_SUPABASE_URL=https://tu-proyecto.supabase.co
EXPO_PUBLIC_SUPABASE_KEY=tu_clave_publica_anon
EXPO_PUBLIC_EXERCISE_API_KEY=tu_api_key_de_exerciseapi
```

Solo se utilizan variables con prefijo `EXPO_PUBLIC_`. Nunca incluyas claves `service_role` en el repositorio ni en el código cliente.

## Ejecución local

Requisitos previos: Node.js, npm y Expo Go (o un emulador Android/iOS).

```bash
# Instalar dependencias
npm install

# Iniciar el servidor de desarrollo de Expo
npx expo start
```

Comandos adicionales:

```bash
npx tsc --noEmit   # Verificación de tipos con TypeScript
npm run lint       # Linter de Expo
```

## Autor

Adrián Galván — [GitHub](https://github.com/AdrianGGza) · [LinkedIn](https://linkedin.com/in/adrian-galvan-5411b7432)
