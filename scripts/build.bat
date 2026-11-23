@echo off
REM ====================================================================
REM Compilador de WebAssembly para Windows (Command Prompt)
REM ====================================================================

echo ===================================================
echo   Compilando calculator.c a WebAssembly con Emscripten
echo ===================================================

where docker >nul 2>nul
if %ERRORLEVEL% neq 0 (
    echo [ERROR] No se encontro Docker en el PATH. Inicia Docker Desktop.
    echo Consulta GUIA_INSTALACION_WINDOWS.md si necesitas ayuda.
    pause
    exit /b 1
)

if not exist solucion (
    mkdir solucion
)

echo Compilando src/calculator.c...

docker run --rm -v "%CD%:/work" -w /work emscripten/emsdk emcc src/calculator.c -O3 --no-entry -s STANDALONE_WASM -s "EXPORTED_FUNCTIONS=['_sumar','_restar','_multiplicar','_dividir','_potencia','_factorial']" -o solucion/calculator.wasm

if %ERRORLEVEL% equ 0 (
    echo [EXITO] Compilacion completada: solucion/calculator.wasm generado.
    echo Ahora puedes recargar la aplicacion servida por HTTP.
) else (
    echo [ERROR] Hubo un problema durante la compilacion.
)

pause
