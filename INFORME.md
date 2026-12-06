# Informe – Taller Calculadora Científica con WebAssembly

**Modalidad:** individual
**Navegador:** Chromium 158.0.8127.88 (motor V8)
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
| Suma básica | **15.2 ms** | 26.4 ms | 18.4, 15.5, 14.8, 13.6, 13.5 | 26.4, 26.9, 26.2, 26.4, 26.2 |
| Factorial iterativo (n 10–20) | **33.8 ms** | 39.3 ms | 33.1, 34.4, 33.0, 33.5, 34.8 | 39.5, 39.9, 39.7, 38.9, 38.6 |

### Preguntas de cierre

1. **¿Qué tarea corresponde a JavaScript y cuál a WebAssembly?** JavaScript gestiona la interfaz: eventos de botones, DOM, estado de la calculadora, formato de resultados y registro. WebAssembly es el motor numérico: recibe `f64`, calcula (suma, resta, multiplicación, división, potencia, factorial) y devuelve el resultado.
2. **¿Por qué `5.5!` se rechaza y `171!` produce infinito?** `5.5!` está fuera del dominio del factorial clásico (no es entero), así que se devuelve `NaN`. `171!` sí es válido matemáticamente, pero su valor supera el máximo de un `double`, así que IEEE 754 lo representa como `Infinity`.
3. **¿Cuál fue más rápido? ¿La diferencia incluye un cambio de contexto del sistema operativo?** En mis mediciones JavaScript fue más rápido en ambos casos: suma 15.2 ms frente a 26.4 ms, y factorial 33.8 ms frente a 39.3 ms. Son operaciones muy pequeñas: el JIT de V8 optimiza el JavaScript al mismo nivel que WASM, y cada llamada JS→WASM paga la sobrecarga de cruce de frontera (*call boundary overhead*). Esa sobrecarga **no** es un cambio de contexto del sistema operativo: todo ocurre en el mismo hilo y proceso del navegador; solo es el coste de la transición entre los dos entornos de ejecución del motor.

## Captura

![Panel de la calculadora con 5! = 120 y benchmark](captura.png)
