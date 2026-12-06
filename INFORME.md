# Informe – Taller Calculadora Científica con WebAssembly

**Modalidad:** individual
**Navegador:** Google Chrome 148.0.7778.96 (64-bit), motor V8 14.8.178.14, Linux
**Módulo usado:** `solucion/calculator.wasm`, compilado desde `src/calculator.c` con Emscripten (`emcc -O3 --no-entry -s STANDALONE_WASM`)

---

## Actividad 1. Reconocimiento del módulo

- La aplicación se sirvió por HTTP en `http://localhost:8000`. El estado mostró **"Módulo WASM Activo y Conectado"**.
- `8 + 7 = 15` (registro: `WASM: sumar(8, 7) => 15`).
- En la función `sumar` el módulo apila los dos parámetros `f64` y ejecuta la instrucción `f64.add`:

```wat
(func $sumar (param $a f64) (param $b f64) (result f64)
  local.get $a
  local.get $b
  f64.add)
```

## Actividad 2. Implementación en C

> Aquí se resume la lógica de cada función. La implementación completa, con sus comentarios, está en [`src/calculator.c`](src/calculator.c): `potencia` en las líneas 91–97 y `factorial` en las líneas 124–141.

Las dos funciones reciben y devuelven `double`, que en WebAssembly es `f64` y en JavaScript es `Number` (IEEE 754 de 64 bits). Así los valores pasan entre JavaScript y WASM sin conversiones. Las dos llevan la macro `WASM_EXPORT` (`EMSCRIPTEN_KEEPALIVE`), que evita que el compilador las elimine y las deja disponibles como exportaciones del módulo.

### 2.1 `double potencia(double base, double exponente)`

1. **Caso exponente cero:** `if (exponente == 0.0) return 1.0;` garantiza x⁰ = 1 para cualquier base (CP-09) sin llamar a la librería.
2. **Cálculo general:** `return pow(base, exponente);` usa la función de `<math.h>`. Emscripten compila `pow` desde su libm (musl) y la incluye dentro del propio `.wasm`, por eso la función `$potencia` del WAT es larga.
3. **Casos de borde que resuelve `pow()` según IEEE 754:**
   - exponente negativo: `pow(0.5, -2) = 4` (CP-10);
   - base negativa con exponente decimal: `pow(-4, 0.5) = NaN`, porque no tiene resultado real (CP-11).

### 2.2 `double factorial(double n)`

Las validaciones van en orden y cada una retorna de inmediato:

1. **Validación de dominio:** `if (isnan(n) || n < 0.0 || floor(n) != n) return NAN;`
   - `n < 0.0` rechaza los negativos (CP-05).
   - `floor(n) != n` detecta la parte decimal **sin truncar**: `floor(5.5) = 5 ≠ 5.5`, así que `5.5!` da `NaN` en lugar de calcular `5!` (CP-06).
   - `isnan(n)` rechaza una entrada `NaN`. Hace falta porque `NaN < 0` y `floor(NaN) != NaN` no se comportan como un número normal.
2. **Corte por desbordamiento:** `if (n > 170.0) return INFINITY;` se evalúa **antes del bucle**. 170! ≈ 7.26 × 10³⁰⁶ es el mayor factorial representable en `double`, y 171! supera el máximo (≈ 1.79 × 10³⁰⁸). Este corte devuelve `Infinity` al instante para `171!` (CP-08) y para `1000000000!` (CP-12). Sin él, el bucle haría mil millones de iteraciones en el hilo principal y congelaría la pestaña.
3. **Casos base:** `if (n == 0.0 || n == 1.0) return 1.0;` cubre 0! = 1 (CP-04) y 1! = 1.
4. **Producto iterativo:**
   ```c
   double resultado = 1.0;
   for (int i = 2; i <= (int)n; i++) {
       resultado *= (double)i;
   }
   return resultado;
   ```
   El contador es `int`: el paso 2 garantiza que `n ≤ 170`, así que cabe sin problema. El acumulador es `double`, para llegar hasta 170! sin desbordar como pasaría con un entero de 32 o 64 bits. Con `-O3` el compilador desenrolla este bucle de 8 en 8 multiplicaciones, como se ve en el WAT de `$factorial`.

### Compilación

```bash
bash scripts/build.sh   # en Windows: .\scripts\build.ps1
```

Equivale a `emcc src/calculator.c -O3 --no-entry -s STANDALONE_WASM -s "EXPORTED_FUNCTIONS=[...]" -o solucion/calculator.wasm`, ejecutado dentro del contenedor `emscripten/emsdk`:

- `--no-entry`: el módulo es una librería sin `main`.
- `STANDALONE_WASM`: genera un `.wasm` independiente, sin el *glue code* de JavaScript de Emscripten.
- `EXPORTED_FUNCTIONS`: fija las seis funciones que exporta el módulo.

## Actividad 3. Integración con JavaScript

> Aquí se resumen los cambios. El código completo está en [`js/app.js`](js/app.js): potencia en las líneas 287–300 (dentro de `ejecutarCalculo()`) y factorial en las líneas 324–339 (dentro de `ejecutarOperacionCientifica()`).

Al cargar la página, `app.js` busca primero `solucion/calculator.wasm` (el módulo compilado) y, si no existe, usa `wasm/calculator.wasm` (el módulo base). Lo instancia con la API de `WebAssembly` y guarda sus exportaciones en `state.wasmExports`. En los dos `TODO` se cambió el `alert(...)` de "pendiente" por la llamada real al módulo.

### 3.1 Potencia, en `ejecutarCalculo()` (operación binaria)

```js
case 'potencia':
  if (typeof state.wasmExports.potencia !== 'function') {
    agregarLog('La función potencia no está exportada por el módulo WASM.', 'error');
    return;
  }
  resultado = state.wasmExports.potencia(prev, current);
  agregarLog(`WASM: potencia(${prev}, ${current}) => ${resultado}`, 'wasm');
  break;
```

1. **Verificación de la exportación:** `typeof ... !== 'function'` evita un `TypeError` si el módulo cargado no exporta `potencia`. En ese caso deja un error en el registro y sale sin cambiar la pantalla.
2. **Cruce JS → WASM:** `prev` (base) y `current` (exponente) ya son `Number` (`parseFloat` de los operandos). V8 los pasa directamente como `f64` y el retorno `f64` vuelve como `Number`, sin copiar nada a la memoria lineal.
3. **Traza:** `agregarLog(..., 'wasm')` deja la llamada y su resultado en el panel "Registro de Llamadas".
4. **`break` en lugar de `return`:** así la ejecución sigue al código común del final de la función. Ese código pasa el resultado por `formatearResultado()` (convierte `NaN` en "Error: Indefinido" e `Infinity` en "Error: Infinito"), limpia la operación pendiente y actualiza la pantalla.

### 3.2 Factorial, en `ejecutarOperacionCientifica()` (operación unaria)

```js
if (tipo === 'factorial') {
  if (typeof state.wasmExports.factorial !== 'function') {
    agregarLog('La función factorial no está exportada por el módulo WASM.', 'error');
    return;
  }
  resultado = state.wasmExports.factorial(valor);
  agregarLog(`WASM: factorial(${valor}) => ${resultado}`, 'wasm');
  state.previousOperand = `${valor}!`;
}
```

- Tiene la misma verificación de exportación y la misma traza que potencia.
- Recibe un único operando: `valor`, el número que está en pantalla.
- `` state.previousOperand = `${valor}!` `` muestra la expresión (por ejemplo, `5!`) en la línea superior del display, encima del resultado.
- Todas las reglas de dominio (negativos, decimales, n > 170) están en C. JavaScript solo invoca la función y muestra lo que devuelve, sin repetir validaciones.

### Verificación en la interfaz

- Después de recargar con Ctrl + F5, el panel marca `potencia` y `factorial` como **"Implementada y Activa"**.
- `2^8 = 256` y `5! = 120`. El registro muestra `WASM: potencia(2, 8) => 256` y `WASM: factorial(5) => 120`.

## Actividad 4. Validación (suite CP-01 a CP-12)

Comando: `node tests/casos.js solucion/calculator.wasm`

| ID | Operación | Esperado | Obtenido | Estado |
| :---: | :--- | :--- | :--- | :---: |
| CP-01 | 15.5 + 4.5 | 20 | 20 | PASS |
| CP-02 | 8 ÷ 0 | Infinity | Infinity | PASS |
| CP-03 | 0 ÷ 0 | NaN | NaN | PASS |
| CP-04 | 0! | 1 | 1 | PASS |
| CP-05 | (-4)! | NaN | NaN | PASS |
| CP-06 | 5.5! | NaN | NaN | PASS |
| CP-07 | 170! | 7.257415615307994e+306 | 7.257415615307994e+306 | PASS |
| CP-08 | 171! | Infinity | Infinity | PASS |
| CP-09 | 50^0 | 1 | 1 | PASS |
| CP-10 | 0.5^-2 | 4 | 4 | PASS |
| CP-11 | (-4)^0.5 | NaN | NaN | PASS |
| CP-12 | 1000000000! | Infinity (inmediato) | Infinity (inmediato) | PASS |

**Total: 12/12 casos aprobados.**

- **CP-06 (5.5!):** el factorial clásico solo está definido para enteros no negativos. La función comprueba `floor(5.5) = 5 ≠ 5.5` y devuelve `NAN` (la interfaz muestra "Error: Indefinido"). Truncar a `5! = 120` daría un resultado matemáticamente falso.
- **CP-08 (171!):** `170! ≈ 7.26e306` todavía cabe en un `double`. `171! ≈ 1.24e309` supera el máximo representable en IEEE 754 de 64 bits (`≈ 1.79e308`), por lo que el resultado correcto es `+Infinity` ("Error: Infinito").
- **CP-12 (1000000000!):** el resultado también desborda a `Infinity`. Como el `if (n > 170.0) return INFINITY;` está antes del bucle, la respuesta es instantánea. Sin ese corte el bucle iteraría mil millones de veces en el hilo principal y congelaría la pestaña. La suite lo comprueba con un límite de 1 segundo.

## Actividad 5. Benchmark

Configuración: calentamiento de 200,000 operaciones y 5 corridas de 2,000,000 operaciones.

| Operación | JavaScript (prom.) | WebAssembly (prom.) | Corridas JS | Corridas WASM |
| :--- | :---: | :---: | :--- | :--- |
| Suma básica | **29.4 ms** | 82.4 ms | 40.7, 28.6, 26.4, 25.9, 25.5 | 82.7, 83.7, 82.6, 80.7, 82.3 |
| Factorial iterativo (n 10–20) | **67.7 ms** | 109.8 ms | 72.1, 67.8, 66.4, 66.2, 66.2 | 104.7, 108.3, 111.7, 117.6, 106.9 |

### Preguntas de cierre

1. **¿Qué tarea corresponde a JavaScript y cuál a WebAssembly?** JavaScript gestiona la interfaz: eventos de botones, DOM, estado de la calculadora, formato de resultados y registro. WebAssembly es el motor numérico: recibe `f64`, calcula (suma, resta, multiplicación, división, potencia, factorial) y devuelve el resultado.
2. **¿Por qué `5.5!` se rechaza y `171!` produce infinito?** `5.5!` está fuera del dominio del factorial clásico (no es entero), así que se devuelve `NaN`. `171!` sí es válido matemáticamente, pero su valor supera el máximo de un `double`, así que IEEE 754 lo representa como `Infinity`.
3. **¿Cuál fue más rápido? ¿La diferencia incluye un cambio de contexto del sistema operativo?** En mis mediciones JavaScript fue más rápido en ambos casos: suma 29.4 ms frente a 82.4 ms (unas 2.8 veces más rápido) y factorial 67.7 ms frente a 109.8 ms (unas 1.6 veces más rápido). La diferencia es menor en factorial porque cada llamada hace más trabajo (un bucle de 10 a 20 multiplicaciones), así que el costo fijo de cruzar a WASM pesa menos. Son operaciones muy pequeñas: el JIT de V8 optimiza el JavaScript al mismo nivel que WASM, y cada llamada JS→WASM paga la sobrecarga de cruce de frontera (*call boundary overhead*). Esa sobrecarga **no** es un cambio de contexto del sistema operativo: todo ocurre en el mismo hilo y proceso del navegador; solo es el coste de la transición entre los dos entornos de ejecución del motor.

## Captura

![Panel con las funciones activas y el benchmark de factorial en Chrome 148](captura.png)
