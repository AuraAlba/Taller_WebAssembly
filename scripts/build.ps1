# ====================================================================
# Compilador de WebAssembly para Windows (PowerShell)
# ====================================================================

Write-Host "===================================================" -ForegroundColor Cyan
Write-Host "  Compilando calculator.c a WebAssembly (Emscripten)" -ForegroundColor Cyan
Write-Host "===================================================" -ForegroundColor Cyan

# Verificar que emcc esté en el PATH
$emccCmd = Get-Command emcc -ErrorAction SilentlyContinue

if (-not $emccCmd) {
    Write-Host "[ERROR] El comando 'emcc' no fue encontrado en tu entorno." -ForegroundColor Red
    Write-Host "Debes inicializar el entorno de Emscripten en esta terminal ejecutando:" -ForegroundColor Yellow
    Write-Host "  path\hacia\emsdk\emsdk_env.ps1" -ForegroundColor Yellow
    Write-Host "Revisa la guia GUIA_INSTALACION_WINDOWS.md para instrucciones paso a paso." -ForegroundColor Gray
    Exit 1
}

# Crear carpeta solucion si no existe
if (-not (Test-Path "solucion")) {
    New-Item -ItemType Directory -Path "solucion" | Out-Null
}

Write-Host "Ejecutando emcc para generar solucion/calculator.wasm..." -ForegroundColor Green

$exportedFunctions = "['_sumar','_restar','_multiplicar','_dividir','_potencia','_raiz_cuadrada','_factorial']"

emcc src/calculator.c -O3 --no-entry -s STANDALONE_WASM -s "EXPORTED_FUNCTIONS=$exportedFunctions" -o solucion/calculator.wasm

if ($LASTEXITCODE -eq 0) {
    Write-Host "[EXITO] Modulo WebAssembly generado correctamente en solucion/calculator.wasm" -ForegroundColor Green
    Write-Host "Recarga tu navegador para probar los cambios en la aplicacion." -ForegroundColor Cyan
} else {
    Write-Host "[ERROR] La compilacion fallo. Revisa los mensajes de error anteriores." -ForegroundColor Red
}
