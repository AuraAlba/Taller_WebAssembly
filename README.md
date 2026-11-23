# Proyecto Base y Taller Práctico: Calculadora Científica con WebAssembly

Bienvenido al repositorio del **Taller Práctico de WebAssembly**. Este proyecto implementa una calculadora científica híbrida donde la interfaz visual y los eventos de usuario son gestionados por **JavaScript**, mientras que las operaciones matemáticas son computadas a bajo nivel por un módulo en **WebAssembly (WASM)** compilado desde **C**.

El trabajo práctico está diseñado para completarse individualmente en casa en 45 minutos. La instalación de Emscripten y la preparación del proyecto se realizan antes de iniciar el cronómetro.

---

## Documentación del Taller

Para facilitar el desarrollo del taller, todas las guías e instrucciones están organizadas dentro de esta misma carpeta:

1. **[GUIA_TALLER.md](./GUIA_TALLER.md):** Contiene la ruta práctica de 45 minutos, los objetivos, las 5 actividades, los 16 casos de prueba, el benchmark, preguntas opcionales de ampliación y la rúbrica de evaluación.
2. **[GUIA_INSTALACION_WINDOWS.md](./GUIA_INSTALACION_WINDOWS.md):** Manual paso a paso para descargar, preinstalar y activar **Emscripten SDK (`emsdk`)** en Windows 10/11 sin errores de terminal.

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
│   └── casos.js                 # 16 casos CP-01 a CP-16; acepta ruta opcional al WASM
├── wasm/
│   ├── calculator.wasm          # Módulo binario WebAssembly (funcional desde el inicio)
│   └── calculator.wat           # Representación textual en formato WAT
├── scripts/
│   ├── build.bat                # Compilación automatizada para Windows CMD
│   ├── build.ps1                # Compilación automatizada para Windows PowerShell
│   └── build.sh                 # Compilación automatizada para Linux / macOS
├── GUIA_INSTALACION_WINDOWS.md  # Guía de instalación de Emscripten en Windows
├── GUIA_TALLER.md               # Guía completa y actividades del taller
└── README.md                    # Este archivo de bienvenida e inicio rápido
```

---

## Inicio Rápido

El proyecto incluye un módulo `calculator.wasm` inicial **completamente funcional** que ya resuelve suma, resta, multiplicación y división. Puedes ejecutar la aplicación de inmediato para comprobar la comunicación entre JavaScript y WebAssembly.

### Regla Obligatoria: Servidor HTTP Local
WebAssembly se instancia mediante la API `fetch()`. **No abras `index.html` haciendo doble clic** (`file://`), pues las políticas de seguridad del navegador bloquearán la carga del binario `.wasm`.

Utiliza cualquiera de estas opciones:

#### Opción A: Extensión "Live Server" de VS Code (Recomendada)
1. Abre esta carpeta en **Visual Studio Code**.
2. Instala la extensión **Live Server** (creada por *Ritwick Dey*).
3. Haz clic derecho sobre `index.html` y selecciona **"Open with Live Server"**.
4. Tu navegador se abrirá automáticamente en `http://127.0.0.1:5500`.

#### Opción B: Con Python
Abre una terminal en esta carpeta y ejecuta:
```bash
python -m http.server 8000
```
Luego abre en tu navegador: [http://localhost:8000](http://localhost:8000)

---

## ¿Cómo Compilar tras Completar las Actividades?

Completa las actividades en `src/calculator.c` y `js/app.js`. El starter conserva los bloques `TODO` para que los estudiantes implementen las operaciones científicas y las conecten a WebAssembly.

1. Asegúrate de tener activa la terminal con Emscripten (`emsdk_env.ps1`).
2. Ejecuta el script de compilación correspondiente:
   - **En Windows (PowerShell):** `.\scripts\build.ps1`
   - **En Windows (CMD):** `scripts\build.bat`
   - **En Linux / macOS:** `./scripts/build.sh`
3. Ejecuta `node tests/casos.js solucion/calculator.wasm` para validar los 16 casos CP-01 a CP-16. Al inicio, los casos científicos fallarán hasta que completes la implementación.

Consulta la **[GUIA_TALLER.md](./GUIA_TALLER.md)** para comenzar con la **Actividad 1**.
