/**
 * ====================================================================
 * TALLER PRÁCTICO DE WEBASSEMBLY - CALCULADORA CIENTÍFICA
 * ====================================================================
 * Archivo: calculator.c
 * Descripción: Módulo en lenguaje C que contiene las funciones matemáticas
 *              exportadas para su ejecución en el navegador mediante WebAssembly.
 * 
 * Compilación a WASM con Emscripten:
 *   emcc src/calculator.c -O3 --no-entry -s STANDALONE_WASM \
 *        -s "EXPORTED_FUNCTIONS=['_sumar','_restar','_multiplicar','_dividir','_potencia','_raiz_cuadrada','_factorial']" \
 *        -o solucion/calculator.wasm
 * ====================================================================
 */

#ifdef __EMSCRIPTEN__
#include <emscripten.h>
#define WASM_EXPORT EMSCRIPTEN_KEEPALIVE
#else
#define WASM_EXPORT
#endif

#include <math.h>

/* ====================================================================
 * SECCIÓN 1: OPERACIONES BÁSICAS (YA IMPLEMENTADAS)
 * Utiliza estas funciones como referencia de sintaxis y tipos de datos.
 * Nota: El tipo 'double' en C equivale a 'f64' en WebAssembly y al
 *       tipo primitivo Number (IEEE 754 de 64 bits) en JavaScript.
 * ==================================================================== */

/**
 * Realiza la suma de dos números reales.
 */
WASM_EXPORT
double sumar(double a, double b) {
    return a + b;
}

/**
 * Realiza la resta de dos números reales.
 */
WASM_EXPORT
double restar(double a, double b) {
    return a - b;
}

/**
 * Realiza la multiplicación de dos números reales.
 */
WASM_EXPORT
double multiplicar(double a, double b) {
    return a * b;
}

/**
 * Realiza la división de dos números reales.
 * Controla la división por cero retornando NAN (0/0) o INFINITY (a/0).
 */
WASM_EXPORT
double dividir(double a, double b) {
    if (b == 0.0) {
        if (a == 0.0) {
            return NAN;
        }
        return (a > 0.0) ? INFINITY : -INFINITY;
    }
    return a / b;
}


/* ====================================================================
 * SECCIÓN 2: OPERACIONES CIENTÍFICAS (ACTIVIDAD 2 - PARA COMPLETAR)
 * Los estudiantes deben implementar la lógica de las siguientes funciones.
 * ==================================================================== */

/**
 * TODO: Actividad 2.1 - Potencia
 * Calcula base elevada al exponente (base^exponente).
 * 
 * Consideraciones para el estudiante:
 * 1. Puedes utilizar pow(base, exponente) de la librería <math.h> o un ciclo.
 * 2. Considera qué ocurre si el exponente es 0 (debe retornar 1.0).
 * 3. En la aritmética de reales, si la base es negativa y el exponente tiene parte
 *    decimal (ej. (-4)^0.5), el resultado no pertenece a los reales y pow() retornará NAN.
 * 
 * Reemplaza el 'return 0.0;' con tu implementación.
 */
WASM_EXPORT
double potencia(double base, double exponente) {
    // >>> INSERTA TU CÓDIGO AQUÍ (Actividad 2.1) <<<
    return 0.0;
}

/**
 * TODO: Actividad 2.2 - Raíz Cuadrada
 * Calcula la raíz cuadrada de un número real no negativo.
 * 
 * Consideraciones para el estudiante:
 * 1. Puedes utilizar sqrt(numero) de <math.h>.
 * 2. Si el número es negativo (numero < 0.0), no tiene raíz real:
 *    debes retornar la constante NAN (Not a Number, disponible en <math.h>).
 * 
 * Reemplaza el 'return 0.0;' con tu implementación.
 */
WASM_EXPORT
double raiz_cuadrada(double numero) {
    // >>> INSERTA TU CÓDIGO AQUÍ (Actividad 2.2) <<<
    return 0.0;
}

/**
 * TODO: Actividad 2.3 - Factorial
 * Calcula el factorial de un número entero no negativo n (n!).
 * Ejemplo: 5! = 5 * 4 * 3 * 2 * 1 = 120.
 * 
 * Consideraciones para el estudiante:
 * 1. Validación de dominio estricta (¡Evitar truncar decimales!):
 *    - Si n < 0: el factorial no está definido para negativos (retorna NAN).
 *    - Si n tiene parte decimal (ej. 5.5): NO debes truncarlo silenciosamente.
 *      La función clásica de factorial solo está definida para números enteros.
 *      Debes verificar si floor(n) != n y, de ser así, retornar NAN.
 * 2. Casos base:
 *    - Si n == 0 o n == 1: el resultado es 1.0.
 * 3. Cálculo iterativo:
 *    - Utiliza un bucle 'for' acumulativo multiplicando los valores hasta n.
 * 4. Límite de desbordamiento (IEEE 754) y protección del navegador:
 *    - Para valores de n > 170, el factorial supera 1.79e+308 y desborda a INFINITY.
 *    - OBLIGATORIO: retorna INFINITY de inmediato con 'if (n > 170.0)'. Si dejas que el
 *      bucle llegue hasta n, una entrada como 1000000000 hace que el bucle itere más de
 *      mil millones de veces y congela la pestaña del navegador (el cálculo corre en el
 *      hilo principal).
 * 
 * Reemplaza el 'return 0.0;' con tu implementación.
 */
WASM_EXPORT
double factorial(double n) {
    // >>> INSERTA TU CÓDIGO AQUÍ (Actividad 2.3) <<<
    return 0.0;
}
