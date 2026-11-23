# Proyecto Base y Taller Práctico: Calculadora Científica con WebAssembly

Bienvenido al repositorio del **Taller Práctico de WebAssembly**. Este proyecto implementa una calculadora científica híbrida donde la interfaz visual y los eventos de usuario son gestionados por **JavaScript**, mientras que las operaciones matemáticas son computadas a bajo nivel por un módulo en **WebAssembly (WASM)** compilado desde **C**.

El trabajo práctico está diseñado para completarse individualmente en casa en 45 minutos. Git se usa desde Windows y Emscripten se ejecuta en un contenedor Docker, sin instalar Emscripten localmente. Docker Desktop, el proyecto clonado y la imagen descargada deben estar listos antes de iniciar el cronómetro.

---

## Documentación del Taller

Para facilitar el desarrollo del taller, todas las guías e instrucciones están organizadas dentro de esta misma carpeta:

1. **[GUIA_TALLER.md](./GUIA_TALLER.md):** Contiene la ruta práctica de 45 minutos, las actividades, los 12 casos de prueba, el benchmark, las preguntas de cierre y la rúbrica.
2. **[GUIA_INSTALACION_WINDOWS.md](./GUIA_INSTALACION_WINDOWS.md):** Instrucciones para compilar y servir con Docker en Windows, y subir cambios con Git instalado en Windows.

---

## Estructura del Repositorio

```text
├── index.html                   # Interfaz de usuario (HTML5)
├── css/
│   └── style.css                # Estilos visuales de la aplicación
├── js/
│   └── app.js                   # Orquestación en JavaScript (TODO Actividad 3)
├── src/
│   └── calculator.c             # Funciones matemáticas en C (TODO Actividad 2)
├── solucion/
│   └── calculator.wasm          # Salida generada por el estudiante; no sobrescribe wasm/
├── tests/
│   └── casos.js                 # 12 casos CP-01 a CP-12; acepta ruta opcional al WASM
├── wasm/
│   ├── calculator.wasm          # Módulo binario WebAssembly (funcional desde el inicio)
│   └── calculator.wat           # Representación textual en formato WAT
├── scripts/
│   ├── build.bat                # Compilación automatizada para Windows CMD
│   ├── build.ps1                # Compilación automatizada para Windows PowerShell
│   └── build.sh                 # Compilación automatizada para Linux / macOS
├── GUIA_INSTALACION_WINDOWS.md  # Guía para Docker y compilación en Windows
├── GUIA_TALLER.md               # Guía completa y actividades del taller
└── README.md                    # Este archivo de bienvenida e inicio rápido
```

---

## Inicio Rápido

El proyecto incluye un módulo `calculator.wasm` inicial **completamente funcional** que ya resuelve suma, resta, multiplicación y división. Puedes ejecutar la aplicación de inmediato para comprobar la comunicación entre JavaScript y WebAssembly.

### Regla Obligatoria: Servidor HTTP Local
WebAssembly se instancia mediante la API `fetch()`. **No abras `index.html` haciendo doble clic** (`file://`), pues las políticas de seguridad del navegador bloquearán la carga del binario `.wasm`.

Desde PowerShell en la carpeta del proyecto, inicia el servidor HTTP con Docker:

```powershell
docker run --rm -p 8000:8000 -v "${PWD}:/work" -w /work emscripten/emsdk python3 -m http.server 8000 --bind 0.0.0.0
```

Deja la terminal abierta y visita [http://localhost:8000](http://localhost:8000). No necesitas instalar Python ni Live Server.

---

## ¿Cómo Compilar tras Completar las Actividades?

Completa las actividades en `src/calculator.c` y `js/app.js`. El starter conserva los bloques `TODO` para que los estudiantes implementen las operaciones científicas y las conecten a WebAssembly.

1. Inicia Docker Desktop y abre PowerShell en la carpeta del proyecto.
2. Ejecuta el script de compilación correspondiente:
   - **En Windows (PowerShell):** `.\scripts\build.ps1`
   - **En Windows (CMD):** `scripts\build.bat`
   - **En Linux / macOS:** `./scripts/build.sh`
3. Ejecuta `docker run --rm -v "${PWD}:/work" -w /work emscripten/emsdk node tests/casos.js solucion/calculator.wasm` para validar los 12 casos CP-01 a CP-12 sin instalar Node.js en Windows. Al inicio, los casos científicos fallarán hasta que completes la implementación.

Consulta la **[GUIA_TALLER.md](./GUIA_TALLER.md)** para comenzar con la **Actividad 1**.
