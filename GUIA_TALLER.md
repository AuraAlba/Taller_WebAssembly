# Guía de Taller Práctico: Calculadora Científica con WebAssembly y JavaScript

**Asignatura:** Desarrollo de Software / Tecnologías Web  
**Nivel:** Intermedio - Básico  
**Duración Estimada:** 45 minutos (5 + 12 + 10 + 10 + 8)
**Tecnologías:** C, WebAssembly (WASM), Formato WAT, JavaScript (ES6+), HTML5, CSS3, Emscripten  
**Ubicación de archivos:** Todos los archivos del proyecto, la guía del taller y la guía de instalación se encuentran centralizados en esta misma carpeta.

---

## 1. Objetivos del Taller

Al finalizar este taller práctico, serás capaz de:
1. Comprender la **arquitectura de ejecución híbrida** en el navegador, diferenciando las responsabilidades de JavaScript (interfaz, eventos, DOM) y WebAssembly (cómputo numérico intensivo, memoria lineal y tipado estricto).
2. Modificar código fuente en **lenguaje C** y compilarlo a un módulo binario independiente **`.wasm`** utilizando el compilador `emcc` de **Emscripten**.
3. Inspeccionar y comprender la representación textual de WebAssembly (**formato WAT**) en las herramientas de desarrollo del navegador (**DevTools**) y en archivos locales basados en S-expressions.
4. Integrar módulos WebAssembly en una aplicación web mediante la API estándar de JavaScript (`WebAssembly.instantiateStreaming` / `WebAssembly.instantiate`).
5. Realizar pruebas de robustez con casos de borde numéricos (indeterminaciones, decimales no permitidos, desbordamientos de punto flotante IEEE 754) y analizar el **rendimiento comparativo** con metodologías de medición rigurosas (calentamiento previo y promedios) comprendiendo la sobrecarga de cruce de frontera (*call boundary overhead*).

---

## 2. Contexto del Problema y Justificación Tecnológica

En el guion de clase aprendimos que WebAssembly no viene a reemplazar a JavaScript, sino a colaborar con él:
> *"Es como un restaurante: JavaScript es el mesero que atiende al cliente en las mesas y WebAssembly es la cocina que hace el trabajo pesado."*

En aplicaciones web exigentes (como Figma, Google Earth, edición de video o videojuegos en el navegador), JavaScript puede experimentar variaciones de rendimiento debido a su naturaleza dinámica y a las pausas aleatorias de su recolector de basura (*Garbage Collector*).

En este taller construirás una **Calculadora Científica Híbrida**:
- **JavaScript (`js/app.js`):** Gestiona los clics de los botones, actualiza la pantalla, valida estados y orquesta las invocaciones.
- **WebAssembly (`wasm/calculator.wasm` compilado desde `src/calculator.c`):** Actúa como motor numérico puro. Recibe parámetros flotantes de 64 bits (`double` / `f64`), ejecuta las operaciones aritméticas y científicas, y retorna los resultados directamente.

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
|                                 | - raiz_cuadrada     |   |
|                                 | - factorial         |   |
|                                 +---------------------+   |
+-----------------------------------------------------------+
```

---

## 3. Preparación del Entorno: ¿Qué hacer ANTES y DURANTE la clase?

Para aprovechar los 45 minutos de trabajo práctico, instala y activa Emscripten antes de la sesión. La preparación se divide en dos fases:

### Fase A: Preparación en Casa (ANTES de la sesión)
Debes traer instalado en tu equipo:
1. **Visual Studio Code** con la extensión **Live Server** (creada por *Ritwick Dey*).
2. **Git para Windows / macOS / Linux**.
3. **Python 3** (opcional, como servidor HTTP alternativo).
4. **Navegador Web Moderno** (Google Chrome, Mozilla Firefox o Microsoft Edge).
5. **Descarga y preinstalación de Emscripten SDK (`emsdk`):**
   - Sigue los pasos 1, 2 y 3 del archivo [GUIA_INSTALACION_WINDOWS.md](./GUIA_INSTALACION_WINDOWS.md).
   - *Nota:* La descarga e instalación de herramientas de Emscripten pesa ~1.5 GB. **Debe realizarse antes de clase** para no congestionar la red del laboratorio.

### Fase B: Configuración al iniciar la clase (DURANTE la sesión)
1. Abrir la carpeta del proyecto en VS Code.
2. Abrir una terminal integrada en VS Code y activar Emscripten para la sesión:
   - En Windows (PowerShell):
     ```powershell
     Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
     C:\emsdk\emsdk_env.ps1
     ```
   - En Windows (CMD):
     ```cmd
     C:\emsdk\emsdk_env.bat
     ```
   - En Linux/macOS:
     ```bash
     source ~/emsdk/emsdk_env.sh
     ```
3. Verificar la disponibilidad del compilador:
   ```powershell
   emcc -v
   ```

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
│   └── casos.js                 # 16 pruebas CP-01 a CP-16 para el módulo WASM
├── scripts/
│   ├── build.bat                # Script de compilación Windows CMD
│   ├── build.ps1                # Script de compilación Windows PowerShell
│   └── build.sh                 # Script de compilación Linux / macOS
├── GUIA_INSTALACION_WINDOWS.md  # Manual paso a paso de Emscripten en Windows
├── GUIA_TALLER.md               # Este documento con las actividades e instrucciones
└── README.md                    # Instrucciones de inicio rápido del repositorio
```

---

## 5. Actividades del Taller Paso a Paso

### Actividad 1. Reconocimiento de la Arquitectura y Observación de WAT en DevTools (5 minutos)

1. **Iniciar el servidor local:**  
   Haz clic derecho en `index.html` > **Open with Live Server** (o ejecuta en terminal `python -m http.server 8000`).  
   *Recuerda:* Nunca abras el archivo directamente con doble clic (`file://`), ya que las políticas de seguridad del navegador bloquearán la carga del binario `.wasm`.
2. **Comprobar el funcionamiento inicial:**  
   Prueba operaciones básicas como `8 + 7`, `15 - 9`, `6 * 4`, `20 / 4`. Verifica que el indicador muestre **"Módulo WASM Activo y Conectado"** y que el panel de registro muestre las llamadas hacia WebAssembly.
3. **Observación del formato WAT en DevTools (Instrucciones detalladas):**
   - **En Google Chrome / Microsoft Edge:**
     1. Presiona **F12** y abre la pestaña **Sources** (Fuentes).
     2. En el panel izquierdo de navegación (árbol de archivos), busca el origen `localhost:PORT` y expande la carpeta `wasm/`. También puede aparecer una sección especial llamada `wasm://`.
     3. Selecciona el archivo `calculator.wasm`.
     4. Observa cómo Chrome desensambla el binario `.wasm` a texto en formato **WAT** en la ventana central.
     5. Ubica la función `$sumar`. Coloca un **punto de interrupción (breakpoint)** haciendo clic en el número de línea que contiene la instrucción `f64.add`.
     6. Vuelve a la calculadora y presiona `5 + 3 =`. La ejecución se pausará en el navegador justo en la instrucción de WebAssembly, permitiéndote inspeccionar los valores en la pila. Quita el breakpoint para continuar.
   - **En Mozilla Firefox:**
     1. Presiona **F12** y abre la pestaña **Debugger** (Depurador).
     2. En el panel izquierdo de fuentes, localiza `wasm/calculator.wasm`.
     3. Firefox mostrará la vista desensamblada con la sintaxis de S-expressions coloreada.
4. **Comparación con el archivo local:**  
   Abre el archivo [wasm/calculator.wat](./wasm/calculator.wat) en tu editor. Compara su contenido con lo observado en el navegador y analiza las instrucciones de la máquina de pila (`local.get`, `local.get`, `f64.add`).

---

### Actividad 2. Implementación de Funciones Científicas en C (12 minutos)

Abre el archivo [src/calculator.c](./src/calculator.c). Localiza los bloques marcados con `TODO` y completa las tres operaciones científicas:

1. **Actividad 2.1: Potencia (`potencia`)**
   - Firma: `double potencia(double base, double exponente)`
   - Implementa $\text{base}^{\text{exponente}}$ apoyándote en `pow()` de `<math.h>`.
   - Considera: si `exponente == 0.0`, debe retornar `1.0`. Si la base es negativa y el exponente es decimal (ej. $(-4)^{0.5}$), `pow()` retornará automáticamente `NAN` (la raíz de un negativo no tiene solución en los reales).
2. **Actividad 2.2: Raíz Cuadrada (`raiz_cuadrada`)**
   - Firma: `double raiz_cuadrada(double numero)`
   - Implementa el cálculo con `sqrt(numero)` de `<math.h>`.
   - **Validación de borde:** Si `numero < 0.0`, no existe solución real: retorna la constante `NAN`.
3. **Actividad 2.3: Factorial (`factorial`) — ¡Validación estricta sin truncar decimales!**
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

1. **Compilar el archivo en C a WebAssembly:**  
   Con tu terminal de VS Code y el entorno de Emscripten activo, ejecuta:
   - En Windows (PowerShell):
     ```powershell
     .\scripts\build.ps1
     ```
   - En Windows (CMD):
     ```cmd
     scripts\build.bat
     ```
   - O directamente con el comando `emcc`:
     ```powershell
     emcc src/calculator.c -O3 --no-entry -s STANDALONE_WASM -s "EXPORTED_FUNCTIONS=['_sumar','_restar','_multiplicar','_dividir','_potencia','_raiz_cuadrada','_factorial']" -o solucion/calculator.wasm
     ```
   El script compila tu trabajo en `src/calculator.c` a `solucion/calculator.wasm`; conserva `wasm/calculator.wasm` como módulo base del taller.

2. **Integrar en JavaScript ([js/app.js](./js/app.js)):**  
   Busca los bloques marcados con `TODO: Actividad 3`. Actualmente cada bloque solo muestra un `alert` de "pendiente": debes reemplazarlo por la llamada real a WebAssembly:
   - En `ejecutarCalculo()`: Conecta la operación binaria `potencia` con `state.wasmExports.potencia(prev, current)`.
   - En `ejecutarOperacionCientifica()`: Conecta las operaciones unarias `raiz_cuadrada` y `factorial` con `state.wasmExports.raiz_cuadrada(valor)` y `state.wasmExports.factorial(valor)`.
3. **Probar en la interfaz:**  
   Recarga la página con **Ctrl + F5** (para evitar que el navegador use la versión anterior en caché).  
   Comprueba que en el panel lateral las funciones cambien a **"Exportada y Lista"** o **"Implementada y Activa"** (color verde).  
   Prueba en la interfaz:
   - $2^8 = 256$
   - $\sqrt{144} = 12$
   - $5! = 120$

---

### Actividad 4. Validación Rigurosa y Pruebas de Borde (10 minutos)

Ejecuta cada uno de los siguientes 16 casos de prueba en tu calculadora. Registra en tu informe los resultados obtenidos y la justificación técnica de lo ocurrido:

| ID | Operación | Entrada en Calculadora | Resultado Esperado | Resultado Obtenido | Justificación Técnica (IEEE 754 y Tipos) |
| :---: | :--- | :--- | :--- | :--- | :--- |
| **CP-01** | Suma básica | `15.5 + 4.5` | `20` | | Precisión de coma flotante de 64 bits. |
| **CP-02** | División por Cero | `8 ÷ 0` | `Error: Infinito` | | $a/0$ con $a>0$ genera $+\infty$ (`Infinity`). |
| **CP-03** | Indeterminación | `0 ÷ 0` | `Error: Indefinido` | | Forma indeterminada $0/0$ produce `NAN`. |
| **CP-04** | Raíz de positivo | `√144` | `12` | | Raíz entera exacta. |
| **CP-05** | Raíz de decimal | `√0.25` | `0.5` | | $0.5 \times 0.5 = 0.25$. |
| **CP-06** | Raíz de cero | `√0` | `0` | | Raíz nula. |
| **CP-07** | Raíz de negativo | `√(-9)` | `Error: Indefinido` | | Sin solución en los reales; retorna `NAN`. |
| **CP-08** | Factorial de cero | `0!` | `1` | | Axioma matemático $0! = 1$. |
| **CP-09** | Factorial de negativo | `(-4)!` | `Error: Indefinido` | | Factorial no definido en negativos; retorna `NAN`. |
| **CP-10** | Factorial de decimal | `5.5!` | `Error: Indefinido` | | **Rechazo de decimales:** `floor(5.5) != 5.5`, retorna `NAN`. |
| **CP-11** | Factorial límite | `170!` | `~7.2574e+306` | | Límite superior exacto antes de overflow en double. |
| **CP-12** | Factorial overflow | `171!` | `Error: Infinito` | | Desbordamiento a `Infinity` ($> 1.79 \times 10^{308}$). |
| **CP-13** | Potencia cero | `50 ^ 0` | `1` | | Todo número elevado a la 0 da 1. |
| **CP-14** | Potencia negativa | `0.5 ^ (-2)` | `4` | | $(1/2)^{-2} = 2^2 = 4$. |
| **CP-15** | Base neg. / exp. dec. | `(-4) ^ 0.5` | `Error: Indefinido` | | Equivalente a $\sqrt{-4}$; retorna `NAN`. |
| **CP-16** | Factorial entrada enorme | `1000000000!` | `Error: Infinito` (respuesta instantánea) | | $n > 170$ desborda a `Infinity`. Si la página se congela, falta el corte `if (n > 170.0)` antes del bucle. |

También puedes ejecutar los mismos 16 casos directamente contra un módulo compilado. El argumento es opcional y, si se omite, se usa el WASM base:

```bash
node tests/casos.js
node tests/casos.js solucion/calculator.wasm
```

---

### Actividad 5. Análisis de Rendimiento y Sobrecarga de Frontera (Benchmark) (8 minutos)

En el panel inferior encontrarás el módulo de **Benchmark**. Un microbenchmark mal diseñado produce conclusiones falsas, por eso este aplica estas reglas de medición:
1. **Fase de calentamiento (*warm-up*):** Ejecuta 200,000 operaciones no cronometradas para que el compilador JIT (TurboFan en Chrome, IonMonkey en Firefox) compile a código máquina y la CPU estabilice su frecuencia.
2. **5 corridas de medición:** Cada una ejecuta 2,000,000 de operaciones. Con pocas iteraciones el tiempo total sería de 1 a 3 ms y quedaría dentro del ruido y de la resolución reducida de `performance.now()`.
3. **Argumentos variables:** La suma usa `(i, i+1)` y el factorial usa `n` entre 10 y 20, para que el motor no pueda precalcular el resultado ni sacarlo fuera del bucle.
4. **Resultado consumido:** Los resultados se acumulan en una suma de control para que el motor no elimine el bucle por considerarlo código muerto.
5. **Promedio y rango:** Se muestra el promedio y, en el registro, cada corrida junto con el mínimo y el máximo.

> El benchmark se cancela si JS y WASM no devuelven el mismo resultado (por ejemplo, si `factorial` sigue siendo el stub). Completa y recompila la Actividad 2 primero.

#### Procedimiento:
1. Selecciona **"Suma básica (a + b)"** y presiona **"Ejecutar Benchmark"**. Repite la medición **3 veces** y anota el promedio de JavaScript y de WebAssembly en cada repetición.
2. Selecciona **"Factorial iterativo (n entre 10 y 20)"** y repite el procedimiento (3 repeticiones).
3. Anota el navegador y la versión que usaste. Compara con un compañero que use otro navegador.

> **No hay un resultado "correcto" esperado.** El rendimiento depende del navegador, de la versión del motor y del equipo. Los motores modernos reducen mucho el costo de llamar a WebAssembly desde JavaScript, y el JIT de JavaScript optimiza bien bucles numéricos simples. Reporta lo que mediste, incluyendo la variación entre repeticiones, y explícalo con los conceptos de abajo.

#### Análisis Conceptual Obligatorio: La Sobrecarga de Frontera (*Call Boundary Overhead*)
> **Importante para la comprensión técnica:**  
> La comunicación entre JavaScript y WebAssembly ocurre en el **mismo hilo de ejecución del sistema operativo y en el mismo proceso de usuario**. Por tanto, **NO es un cambio de contexto del sistema operativo** (no se conmuta entre hilos del kernel ni se guardan registros de CPU a nivel de sistema).
> 
> Lo que ocurre es una **Sobrecarga de Llamada de Interfaz (Foreign Function Interface / FFI Overhead)**:
> 1. El motor de JavaScript debe convertir y validar el tipo dinámico de JavaScript a un valor primitivo `f64` sin etiquetas.
> 2. Se debe ejecutar un código intermediario (*trampoline* o puente de llamada) que traslada los argumentos a la máquina de pila de WebAssembly.
> 3. Se impide la optimización en línea (*inlining*) entre dos representaciones de código diferentes.
> 
> **Conclusión (para contrastar con tus mediciones):** Cada llamada JS→WASM paga un costo fijo de conversión y llamada. Ese costo pesa más cuanto menos trabajo hace la función: en una suma simple el cruce puede costar tanto o más que la suma. En una función que hace más trabajo interno (el factorial, con 10 a 20 multiplicaciones por llamada) ese costo fijo se reparte, y la diferencia entre JS y WASM depende cada vez más de la calidad del código generado y no de la frontera. Como los motores optimizan ambos lados, **el resultado puede variar entre navegadores y versiones**: tu informe debe basarse en tus datos, no en una conclusión asumida.

---

## 6. Retos Opcionales de Profundización (Puntos Extra)

- **Reto A (Operación Módulo):** Implementa `fmod(a, b)` en C, compílala y añade un botón `%` en la interfaz.
- **Reto B (Logaritmo Natural):** Implementa `logaritmo_natural(x)` con `log(x)` en C, validando que para $x \le 0$ retorne `NAN`, y añade el botón `ln` en la fila científica.

---

## 7. Preguntas de Análisis Reflexivo

Desarrolla tus respuestas de manera argumentada y técnica en el informe final:

1. **Separación de Responsabilidades:** ¿Por qué la interfaz y la gestión de eventos se programaron en JavaScript y el cálculo en WebAssembly? ¿Por qué WebAssembly no accede directamente a los elementos del DOM?
2. **Mapeo de Tipos de Datos:** ¿A qué equivale el tipo `double` de C en las instrucciones del binario `.wasm` y en el motor de JavaScript? ¿Por qué esta correspondencia permite pasar valores sin pérdida de precisión ni serialización compleja?
3. **Formato WAT vs Binario WASM:** ¿Cuál es la diferencia entre `calculator.wasm` y `calculator.wat`? ¿Qué rol cumple cada uno durante las etapas de desarrollo, depuración y ejecución?
4. **Ciclo de Compilación:** Al modificar `factorial` en `calculator.c`, ¿por qué es obligatorio recompilar con Emscripten y recargar la página? ¿Qué procesa exactamente el navegador?
5. **Comportamiento ante Valores Especiales:** ¿Qué observaste al ejecutar operaciones como $\sqrt{-9}$ o $5.5!$? ¿Por qué tanto JavaScript como WebAssembly representan estos valores mediante el estándar **IEEE 754**?
6. **Sobrecarga de Frontera (*Boundary Overhead*) y validez del benchmark:** Con tus mediciones (3 repeticiones por operación), explica qué diferencias observaste entre JS y WebAssembly en la suma y en el factorial, y cuánta variación hubo entre repeticiones y navegadores. ¿Por qué cruzar la frontera entre JavaScript y WebAssembly es una sobrecarga de llamada (FFI) y no un cambio de contexto del sistema operativo? ¿Por qué un benchmark con pocas iteraciones, argumentos constantes o resultados sin usar puede dar conclusiones falsas?
7. **Juicio Crítico de Ingeniería:** ¿Consideras técnicamente justificado usar WebAssembly para una calculadora científica básica en producción, o sería más eficiente hacerla 100% en JavaScript? Justifica considerando tamaño de red, complejidad del pipeline de compilación y experiencia de usuario.

---

## 8. Criterios de Evaluación y Rúbrica (100 Puntos)

| Criterio | Descripción | Puntaje |
| :--- | :--- | :---: |
| **1. Código en C (Actividad 2)** | Implementación correcta de `potencia`, `raiz_cuadrada` y `factorial`, incluyendo la validación estricta de decimales (`floor(n) != n -> NAN`). | **25 pts** |
| **2. Integración en JS (Actividad 3)** | Conexión funcional en `app.js`, actualización dinámica de la pantalla y trazas en la consola de registro. | **20 pts** |
| **3. Matriz de Pruebas de Borde (Actividad 4)** | Los 16 casos de prueba documentados con resultados reales y explicaciones técnicas de IEEE 754. | **15 pts** |
| **4. Benchmark Científico (Actividad 5)** | Registro de los promedios de 5 corridas tras calentamiento y análisis riguroso de la sobrecarga de frontera. | **15 pts** |
| **5. Preguntas de Análisis** | Respuestas con fundamentación técnica de ingeniería de software y arquitectura web (sin definiciones copiadas de internet). | **20 pts** |
| **6. Entrega en GitHub y Formato** | Repositorio organizado, historial de commits descriptivo y capturas de pantalla de la aplicación en funcionamiento. | **5 pts** |

---

## 9. Instrucciones de Entrega

1. Crea un repositorio público en tu cuenta de **GitHub** con el nombre `taller-webassembly-calculadora-[tunombre]`.
2. Sube la totalidad de los archivos del proyecto desarrollado.
3. Asegúrate de incluir en la raíz del repositorio tu informe final en un archivo nuevo llamado `INFORME.md` (no sobrescribas el `README.md` del proyecto), el cual debe contener:
   - Datos del estudiante (Nombre, Código, Asignatura, Fecha).
   - Tabla completa de casos de prueba de la **Actividad 4**.
   - Resultados de tiempo del Benchmark de la **Actividad 5** (tabla con las 3 repeticiones por operación, navegador usado y promedios).
   - Respuestas desarrolladas a las **7 Preguntas de Análisis**.
   - Mínimo **3 capturas de pantalla**:
     1. La calculadora ejecutando una operación científica (ej. $5! = 120$ o rechazo de $5.5!$).
     2. Las DevTools mostrando el desensamblado a formato WAT en la pestaña Sources/Debugger.
     3. Los resultados del benchmark en el panel lateral.
4. Envía el enlace de tu repositorio de GitHub antes de la fecha límite fijada por el docente.
