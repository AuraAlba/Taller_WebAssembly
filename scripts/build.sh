#!/usr/bin/env bash
# ====================================================================
# Compilador de WebAssembly para Linux / macOS
# ====================================================================

echo "==================================================="
echo "  Compilando calculator.c a WebAssembly (Emscripten)"
echo "==================================================="

if ! command -v emcc &> /dev/null; then
    echo "[ERROR] El comando 'emcc' no está en tu PATH."
    echo "Ejecuta: source /ruta/hacia/emsdk/emsdk_env.sh"
    exit 1
fi

mkdir -p solucion

echo "Compilando src/calculator.c a solucion/calculator.wasm..."

emcc src/calculator.c -O3 --no-entry -s STANDALONE_WASM \
    -s "EXPORTED_FUNCTIONS=['_sumar','_restar','_multiplicar','_dividir','_potencia','_raiz_cuadrada','_factorial']" \
    -o solucion/calculator.wasm

if [ $? -eq 0 ]; then
    echo "[ÉXITO] Archivo solucion/calculator.wasm generado exitosamente."
else
    echo "[ERROR] Falló la compilación."
    exit 1
fi
