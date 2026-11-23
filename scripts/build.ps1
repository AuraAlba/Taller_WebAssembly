# ====================================================================
# Compilador de WebAssembly para Windows (PowerShell)
# ====================================================================

Write-Host "===================================================" -ForegroundColor Cyan
Write-Host "  Compilando calculator.c a WebAssembly (Emscripten)" -ForegroundColor Cyan
Write-Host "===================================================" -ForegroundColor Cyan

# Verificar que Docker esté disponible
if (-not (Get-Command docker -ErrorAction SilentlyContinue)) {
    Write-Host "[ERROR] No se encontro Docker en el PATH. Inicia Docker Desktop." -ForegroundColor Red
    Exit 1
}

# Crear carpeta solucion si no existe
if (-not (Test-Path "solucion")) {
    New-Item -ItemType Directory -Path "solucion" | Out-Null
}

Write-Host "Ejecutando Emscripten dentro del contenedor Docker..." -ForegroundColor Green

$projectPath = (Get-Location).Path
docker run --rm -v "${projectPath}:/work" -w /work emscripten/emsdk emcc src/calculator.c -O3 --no-entry -s STANDALONE_WASM -s "EXPORTED_FUNCTIONS=['_sumar','_restar','_multiplicar','_dividir','_potencia','_factorial']" -o solucion/calculator.wasm

if ($LASTEXITCODE -eq 0) {
    Write-Host "[EXITO] Modulo WebAssembly generado correctamente en solucion/calculator.wasm" -ForegroundColor Green
    Write-Host "Recarga tu navegador para probar los cambios en la aplicacion." -ForegroundColor Cyan
} else {
    Write-Host "[ERROR] La compilacion fallo. Revisa los mensajes de error anteriores." -ForegroundColor Red
}
