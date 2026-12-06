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

- **`potencia`**: devuelve `1.0` si el exponente es `0`. En cualquier otro caso delega en `pow()`, que devuelve `NAN` cuando la base es negativa y el exponente decimal.
- **`factorial`**:
  1. Devuelve `NAN` si `n` es NaN, si `n < 0` o si `floor(n) != n` (decimales). No trunca.
  2. Devuelve `INFINITY` si `n > 170`, **antes** del bucle.
  3. Devuelve `1.0` para `0` y `1`.
  4. Para el resto multiplica con un `for` de 2 a `n`.

## Actividad 3. Integración con JavaScript

- `ejecutarCalculo()`: el caso `potencia` llama a `state.wasmExports.potencia(prev, current)` y lo registra en el log.
- `ejecutarOperacionCientifica()`: el caso `factorial` llama a `state.wasmExports.factorial(valor)`, registra la traza y guarda `previousOperand = "${valor}!"`.
- En el panel, `potencia` y `factorial` aparecen como **"Implementada y Activa"**.
- Pruebas en la interfaz: `2^8 = 256` y `5! = 120`.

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
