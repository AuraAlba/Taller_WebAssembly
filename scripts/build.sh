#!/usr/bin/env bash
# ====================================================================
# Compilador de WebAssembly para Linux / macOS
# ====================================================================

echo "==================================================="
echo "  Compilando calculator.c a WebAssembly (Emscripten)"
echo "==================================================="

if ! command -v docker &> /dev/null; then
    echo "[ERROR] Docker no está en tu PATH. Inicia Docker Desktop o instala Docker."
    exit 1
fi

mkdir -p solucion

echo "Compilando src/calculator.c a solucion/calculator.wasm..."

docker run --rm -v "$PWD:/work" -w /work emscripten/emsdk emcc src/calculator.c -O3 --no-entry -s STANDALONE_WASM \
    -s "EXPORTED_FUNCTIONS=['_sumar','_restar','_multiplicar','_dividir','_potencia','_factorial']" \
    -o solucion/calculator.wasm

if [ $? -eq 0 ]; then
    echo "[ÉXITO] Archivo solucion/calculator.wasm generado exitosamente."
else
    echo "[ERROR] Falló la compilación."
    exit 1
fi
