# Guía de Taller Práctico: Calculadora Científica con WebAssembly y JavaScript

**Asignatura:** Desarrollo de Software / Tecnologías Web  
**Nivel:** Intermedio - Básico  
**Duración del trabajo práctico:** 45 minutos (3 + 15 + 10 + 8 + 9)
**Modalidad:** Trabajo individual en casa.
**Tecnologías:** C, WebAssembly (WASM), Formato WAT, JavaScript (ES6+), HTML5, CSS3, Emscripten  
**Ubicación de archivos:** Todos los archivos del proyecto, la guía del taller y la guía de instalación se encuentran centralizados en esta misma carpeta.

---

## 1. Objetivos del Taller

Al finalizar este taller práctico, serás capaz de:
1. Comprender la **arquitectura de ejecución híbrida** en el navegador, diferenciando las responsabilidades de JavaScript (interfaz, eventos, DOM) y WebAssembly (cómputo numérico intensivo, memoria lineal y tipado estricto).
2. Modificar código fuente en **lenguaje C** y compilarlo a un módulo binario independiente **`.wasm`** utilizando el compilador `emcc` de **Emscripten**.
3. Inspeccionar la instrucción `f64.add` de WebAssembly en las herramientas de desarrollo del navegador (**DevTools**).
4. Integrar módulos WebAssembly en una aplicación web mediante la API estándar de JavaScript (`WebAssembly.instantiateStreaming` / `WebAssembly.instantiate`).
5. Realizar pruebas de robustez con casos de borde numéricos (indeterminaciones, decimales no permitidos, desbordamientos de punto flotante IEEE 754) y analizar el **rendimiento comparativo** con metodologías de medición rigurosas (calentamiento previo y promedios) comprendiendo la sobrecarga de cruce de frontera (*call boundary overhead*).

---

## 2. Contexto del Problema y Justificación Tecnológica

En la introducción al tema vimos que WebAssembly no viene a reemplazar a JavaScript, sino a colaborar con él:
> *"Es como un restaurante: JavaScript es el mesero que atiende al cliente en las mesas y WebAssembly es la cocina que hace el trabajo pesado."*

En aplicaciones web exigentes (como Figma, Google Earth, edición de video o videojuegos en el navegador), JavaScript puede experimentar variaciones de rendimiento debido a su naturaleza dinámica y a las pausas aleatorias de su recolector de basura (*Garbage Collector*).

En este taller construirás una **Calculadora Científica Híbrida**:
- **JavaScript (`js/app.js`):** Gestiona los clics de los botones, actualiza la pantalla, valida estados y orquesta las invocaciones.
- **WebAssembly (`solucion/calculator.wasm`, compilado desde `src/calculator.c`):** Actúa como motor numérico puro. Recibe parámetros flotantes de 64 bits (`double` / `f64`), ejecuta las operaciones aritméticas y científicas, y retorna los resultados directamente.

```
+-----------------------------------------------------------+
|                      NAVEGADOR WEB                        |
|                                                           |
|   +-----------------------+     +---------------------+   |
|   |      DOM / UI         |     |    JavaScript       |   |
|   |  - Botones y Teclado  | <-> |  - Gestor de eventos|   |
|   |  - Pantalla Display   |     |  - Máquina estados  |   |
|   +-----------------------+     +---------------------+   |
|                                            ^              |
|                             Llamada /      | Retorno de   |
|                             Parámetros     | Resultados   |
|                             (f64 / double) | (f64)        |
|                                            v              |
|                                 +---------------------+   |
|                                 |     WebAssembly     |   |
|                                 |   (calculator.wasm) |   |
|                                 | - sumar, restar     |   |
|                                 | - multiplicar, div  |   |
|                                 | - potencia          |   |
|                                 | - factorial         |   |
|                                 +---------------------+   |
+-----------------------------------------------------------+
```

---

## 3. Preparación en casa

La instalación de Docker Desktop, la clonación del proyecto y la descarga de la imagen se hacen antes de iniciar el cronómetro. Pueden tardar según la conexión y el equipo, por eso no forman parte de los 45 minutos. Emscripten se ejecuta dentro de Docker; no se instala en Windows.

### Antes de iniciar el cronómetro
Prepara en casa:
1. **Docker Desktop** instalado, iniciado y configurado para contenedores Linux.
2. **Git para Windows** instalado y acceso al repositorio donde subirás tu trabajo.
3. **Visual Studio Code** para editar el proyecto.
4. **Navegador web** (Google Chrome, Mozilla Firefox o Microsoft Edge).
5. El repositorio del taller clonado y abierto en VS Code.

### Verificación final en casa
En PowerShell, abre la carpeta del proyecto y confirma que Docker esté activo:
```powershell
docker info
docker run --rm emscripten/emsdk emcc -v
```
La primera ejecución descarga la imagen Docker. Si falla, resuelve el problema de Docker o de conexión antes de iniciar los 45 minutos. Deja el navegador, el proyecto y tu repositorio individual abiertos. Prepara `INFORME.md` con espacios para: CP aprobados, explicación de CP-06/CP-08/CP-12, mediciones de suma y factorial, respuestas a las tres preguntas de cierre y una captura. Confirma que GitHub esté autenticado en Windows; iniciarás el servidor HTTP con Docker en la Actividad 1 y publicarás el trabajo al final.

---

## 4. Estructura de Archivos del Proyecto

Todos los elementos del taller se encuentran en esta carpeta:

```text
├── index.html                   # Interfaz de usuario (HTML5)
├── css/
│   └── style.css                # Estilos visuales de la calculadora y paneles
├── js/
│   └── app.js                   # Orquestación de interfaz, eventos y WASM (Actividad 3)
├── src/
│   └── calculator.c             # Funciones matemáticas en C (Actividad 2)
├── solucion/
│   └── calculator.wasm          # Salida de compilación del estudiante (ignorada por Git)
├── wasm/
│   ├── calculator.wasm          # Binario WASM inicial precompilado y funcional
│   └── calculator.wat           # Representación textual en formato WAT para estudio
├── tests/
│   └── casos.js                 # 12 pruebas CP-01 a CP-12 para el módulo WASM
├── scripts/
│   ├── build.bat                # Script de compilación Windows CMD
│   ├── build.ps1                # Script de compilación Windows PowerShell
│   └── build.sh                 # Script de compilación Linux / macOS
├── GUIA_INSTALACION_WINDOWS.md  # Guía para usar Docker y compilar en Windows
├── GUIA_TALLER.md               # Este documento con las actividades e instrucciones
└── README.md                    # Instrucciones de inicio rápido del repositorio
```

---

## 5. Actividades del Taller Paso a Paso

### Actividad 1. Reconocimiento del módulo WebAssembly (3 minutos)

1. (1 min) Abre otra terminal de PowerShell en la carpeta del proyecto y ejecuta `docker run --rm -p 8000:8000 -v "${PWD}:/work" -w /work emscripten/emsdk python3 -m http.server 8000 --bind 0.0.0.0`. Visita `http://localhost:8000`; no uses `file://`.
2. (1 min) Comprueba que el módulo esté activo y calcula `8 + 7`.
3. (1 min) En DevTools, encuentra `f64.add` en la función de suma del módulo WASM.

---

### Actividad 2. Implementación de Potencia y Factorial en C (15 minutos)

Abre el archivo [src/calculator.c](./src/calculator.c). Completa las dos funciones marcadas con `TODO`:

Distribuye los 15 minutos así: 4 para potencia y 11 para factorial, que requiere más validaciones.

1. **Actividad 2.1: Potencia (`potencia`)**
   - Firma: `double potencia(double base, double exponente)`
   - Implementa $\text{base}^{\text{exponente}}$ apoyándote en `pow()` de `<math.h>`.
   - Considera: si `exponente == 0.0`, debe retornar `1.0`. Si la base es negativa y el exponente es decimal (ej. $(-4)^{0.5}$), `pow()` retornará automáticamente `NAN` (la raíz de un negativo no tiene solución en los reales).
2. **Actividad 2.2: Factorial (`factorial`)**
   - Firma: `double factorial(double n)`
   - Por definición matemática, el factorial clásico solo existe para números **enteros no negativos** ($n \in \mathbb{N}_0$).
   - **Requisito obligatorio de validación:**
     - Si $n < 0.0$: retorna `NAN`.
     - **Si $n$ tiene parte decimal (ej. $5.5$): NO debes truncar el número a entero.** Debes verificar si `floor(n) != n` (o `fmod(n, 1.0) != 0.0`) y retornar `NAN`. Truncar $5.5$ a $5!$ es un error matemático que la calculadora debe rechazar.
     - Si $n == 0.0$ o $n == 1.0$: retorna `1.0`.
   - Calcula el producto mediante un bucle iterativo (`for` de $2$ hasta $n$).
   - **Protección obligatoria de rango:** Para $n > 170$, el resultado supera el límite máximo de un flotante de doble precisión ($1.79 \times 10^{308}$) y debe ser `INFINITY`. Retorna `INFINITY` de inmediato con `if (n > 170.0)` **antes** del bucle. Si el bucle llega hasta `n`, una entrada como `1000000000` itera más de mil millones de veces y **congela la pestaña del navegador** (WASM se ejecuta en el hilo principal, el mismo de la interfaz).

---

### Actividad 3. Compilación e Integración con JavaScript (10 minutos)

Distribuye los 10 minutos así: 2 para compilar, 6 para completar los dos TODO de JavaScript y 2 para recargar y comprobar las operaciones.

1. **Compilar el archivo en C a WebAssembly:**  
   En PowerShell, desde la raíz del proyecto, ejecuta el script. Docker compilará la carpeta compartida con el contenedor de Emscripten:
   - En Windows (PowerShell):
     ```powershell
     .\scripts\build.ps1
     ```
   - En Windows (CMD):
     ```cmd
     scripts\build.bat
     ```
   - O directamente dentro del contenedor Docker:
     ```powershell
     docker run --rm -v "${PWD}:/work" -w /work emscripten/emsdk emcc src/calculator.c -O3 --no-entry -s STANDALONE_WASM -s "EXPORTED_FUNCTIONS=['_sumar','_restar','_multiplicar','_dividir','_potencia','_factorial']" -o solucion/calculator.wasm
     ```
   El script compila tu trabajo en `src/calculator.c` a `solucion/calculator.wasm`; conserva `wasm/calculator.wasm` como módulo base del taller.

2. **Integrar en JavaScript ([js/app.js](./js/app.js)):**  
   Busca los bloques marcados con `TODO: Actividad 3`. Actualmente cada bloque solo muestra un `alert` de "pendiente": debes reemplazarlo por la llamada real a WebAssembly:
   - En `ejecutarCalculo()`: Conecta la operación binaria `potencia` con `state.wasmExports.potencia(prev, current)`.
   - En `ejecutarOperacionCientifica()`: Conecta `factorial` con `state.wasmExports.factorial(valor)`.
3. **Probar en la interfaz:**  
   Recarga la página con **Ctrl + F5** (para evitar que el navegador use la versión anterior en caché).  
   Comprueba que en el panel lateral las funciones cambien a **"Exportada y Lista"** o **"Implementada y Activa"** (color verde).  
   Prueba en la interfaz:
   - $2^8 = 256$
   - $5! = 120$

---

### Actividad 4. Validación Rigurosa y Pruebas de Borde (8 minutos)

No ingreses los 12 casos uno por uno en la interfaz. Ejecuta la suite automática contra el módulo compilado y revisa el resultado de cada CP. Usa la tabla como referencia y explica en tu informe solo CP-06, CP-08 y CP-12. Distribuye los 8 minutos así: 2 para ejecutar la suite, 4 para revisar los resultados y 2 para anotar el resumen:

| ID | Operación | Entrada en Calculadora | Resultado Esperado | Resultado Obtenido | Justificación Técnica (IEEE 754 y Tipos) |
| :---: | :--- | :--- | :--- | :--- | :--- |
| **CP-01** | Suma básica | `15.5 + 4.5` | `20` | | Precisión de coma flotante de 64 bits. |
| **CP-02** | División por Cero | `8 ÷ 0` | `Error: Infinito` | | $a/0$ con $a>0$ genera $+\infty$ (`Infinity`). |
| **CP-03** | Indeterminación | `0 ÷ 0` | `Error: Indefinido` | | Forma indeterminada $0/0$ produce `NAN`. |
| **CP-04** | Factorial de cero | `0!` | `1` | | Axioma matemático $0! = 1$. |
| **CP-05** | Factorial de negativo | `(-4)!` | `Error: Indefinido` | | Factorial no definido en negativos; retorna `NAN`. |
| **CP-06** | Factorial de decimal | `5.5!` | `Error: Indefinido` | | **Rechazo de decimales:** `floor(5.5) != 5.5`, retorna `NAN`. |
| **CP-07** | Factorial límite | `170!` | `~7.2574e+306` | | Límite superior exacto antes de overflow en double. |
| **CP-08** | Factorial overflow | `171!` | `Error: Infinito` | | Desbordamiento a `Infinity` ($> 1.79 \times 10^{308}$). |
| **CP-09** | Potencia cero | `50 ^ 0` | `1` | | Todo número elevado a la 0 da 1. |
| **CP-10** | Potencia negativa | `0.5 ^ (-2)` | `4` | | $(1/2)^{-2} = 2^2 = 4$. |
| **CP-11** | Base negativa y exponente decimal | `(-4) ^ 0.5` | `Error: Indefinido` | | La potencia no tiene resultado real; retorna `NAN`. |
| **CP-12** | Factorial entrada enorme | `1000000000!` | `Error: Infinito` (respuesta instantánea) | | $n > 170$ desborda a `Infinity`; verifica el corte antes del bucle. |

Ejecuta los mismos 12 casos directamente contra un módulo compilado. El argumento es opcional y, si se omite, se usa el WASM base:

```bash
docker run --rm -v "${PWD}:/work" -w /work emscripten/emsdk node tests/casos.js
docker run --rm -v "${PWD}:/work" -w /work emscripten/emsdk node tests/casos.js solucion/calculator.wasm
```

---

### Actividad 5. Benchmark, preguntas y entrega (9 minutos)

En el panel inferior encontrarás el módulo de **Benchmark**. Cada pulsación ya realiza el calentamiento y las cinco corridas internas, por lo que no hace falta repetirla varias veces:
1. **Fase de calentamiento (*warm-up*):** Ejecuta 200,000 operaciones no cronometradas para que el compilador JIT (TurboFan en Chrome, IonMonkey en Firefox) compile a código máquina y la CPU estabilice su frecuencia.
2. **5 corridas de medición:** Cada una ejecuta 2,000,000 de operaciones. Con pocas iteraciones el tiempo total sería de 1 a 3 ms y quedaría dentro del ruido y de la resolución reducida de `performance.now()`.
3. **Argumentos variables:** La suma usa `(i, i+1)` y el factorial usa `n` entre 10 y 20, para que el motor no pueda precalcular el resultado ni sacarlo fuera del bucle.
4. **Resultado consumido:** Los resultados se acumulan en una suma de control para que el motor no elimine el bucle por considerarlo código muerto.
5. **Promedio y rango:** Se muestra el promedio y, en el registro, cada corrida junto con el mínimo y el máximo.

> El benchmark se cancela si JS y WASM no devuelven el mismo resultado (por ejemplo, si `factorial` sigue siendo el stub). Completa y recompila la Actividad 2 primero.

#### Procedimiento dentro de los 9 minutos:
1. (2 min) Ejecuta el benchmark de **Suma básica** una vez. Anota los promedios de JavaScript y WebAssembly.
2. (2 min) Ejecuta el benchmark de **Factorial iterativo** una vez y anota los mismos datos.
3. (3 min) Responde en una frase cada pregunta en `INFORME.md`:
   - ¿Qué tarea corresponde a JavaScript y cuál a WebAssembly en este proyecto?
   - ¿Por qué `5.5!` se rechaza y `171!` produce infinito?
   - Según tus mediciones, ¿cuál fue más rápido en suma y factorial? ¿La diferencia incluye un cambio de contexto del sistema operativo?
4. (2 min) Registra el navegador, guarda una captura del panel y publica `src/calculator.c`, `js/app.js` e `INFORME.md` en el repositorio que preparaste antes de iniciar el cronómetro.

> **No hay un resultado "correcto" esperado.** El rendimiento depende del navegador, de la versión del motor y del equipo. Reporta las mediciones observadas; no supongas de antemano que WebAssembly será más rápido.

---

## 6. Criterios de Evaluación y Rúbrica (100 Puntos)

| Criterio | Descripción | Puntaje |
| :--- | :--- | :---: |
| **1. Código en C (Actividad 2)** | Implementación correcta de `potencia` y `factorial`, incluyendo validación de dominio y límite de overflow. | **30 pts** |
| **2. Integración en JS (Actividad 3)** | Conexión funcional en `app.js`, actualización dinámica de la pantalla y trazas en la consola de registro. | **20 pts** |
| **3. Validación (Actividad 4)** | Suite CP-01 a CP-12 ejecutada; explicación de CP-06, CP-08 y CP-12. | **20 pts** |
| **4. Benchmark y preguntas de cierre (Actividad 5)** | Dos mediciones, tres respuestas breves y conclusión basada en datos. | **20 pts** |
| **5. Informe y publicación** | Informe, captura y archivos requeridos publicados en el repositorio preparado. | **10 pts** |

---

## 7. Entrega dentro de los 45 minutos

Al terminar, `INFORME.md` debe incluir el total de CP aprobados, la explicación de CP-06, CP-08 y CP-12, los promedios de suma y factorial, las tres respuestas de cierre, el navegador y una captura. Publica junto con el informe los dos archivos de código que modificaste. No sobrescribas `README.md`.
