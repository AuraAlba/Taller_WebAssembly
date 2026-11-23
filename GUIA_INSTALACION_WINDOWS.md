# Guía de uso con Docker en Windows

**Entorno:** Windows 10/11, PowerShell, Docker Desktop, Git y Visual Studio Code.

Esta guía usa Docker para compilar C con Emscripten. No es necesario instalar Emscripten, Python ni Git dentro del contenedor. Git permanece en Windows y el proyecto se compila desde una carpeta compartida con Docker.

## 1. Requisitos previos

- Docker Desktop instalado, iniciado y usando contenedores Linux.
- Git para Windows instalado y acceso al repositorio al que subirás tu trabajo.
- Visual Studio Code para editar el proyecto.
- Un navegador web.

La primera compilación descarga la imagen oficial `emscripten/emsdk` y puede tardar según la conexión. Antes del taller, abre Docker Desktop y confirma en PowerShell:

```powershell
docker --version
docker info
```

Clona el repositorio del taller y abre su carpeta en VS Code. Para comprobar que la imagen trae el compilador, ejecuta desde PowerShell:

```powershell
docker run --rm emscripten/emsdk emcc -v
```

## 2. Compilar el proyecto

Abre PowerShell en la carpeta raíz del repositorio. Tras completar los TODO del taller, ejecuta:

```powershell
.\scripts\build.ps1
```

El script monta la carpeta del proyecto dentro de un contenedor temporal, compila `src/calculator.c` y crea `solucion/calculator.wasm` en la carpeta de Windows. No modifica `wasm/calculator.wasm`.

También puedes compilar directamente con este comando:

```powershell
docker run --rm -v "${PWD}:/work" -w /work emscripten/emsdk emcc src/calculator.c -O3 --no-entry -s STANDALONE_WASM -s "EXPORTED_FUNCTIONS=['_sumar','_restar','_multiplicar','_dividir','_potencia','_factorial']" -o solucion/calculator.wasm
```

Para revisar los casos sin instalar Node.js en Windows, ejecútalos con el Node incluido en el contenedor:

```powershell
docker run --rm -v "${PWD}:/work" -w /work emscripten/emsdk node tests/casos.js solucion/calculator.wasm
```

## 3. Servir la aplicación y subir el trabajo

No necesitas instalar Python ni la extensión Live Server. Abre una segunda ventana de PowerShell en la carpeta del proyecto y ejecuta:

```powershell
docker run --rm -p 8000:8000 -v "${PWD}:/work" -w /work emscripten/emsdk python3 -m http.server 8000 --bind 0.0.0.0
```

Deja esa terminal abierta y visita [http://localhost:8000](http://localhost:8000). La página debe abrirse mediante HTTP, no con `file://`.

Usa Git desde PowerShell o la interfaz de VS Code para revisar los cambios, crear tu commit y subirlo al repositorio personal. La autenticación de GitHub se realiza desde Windows; no guardes credenciales dentro de la imagen Docker.

## 4. Solución de problemas

- **Docker no responde:** abre Docker Desktop, espera que indique que está iniciado y vuelve a ejecutar `docker info`.
- **No se encuentra el proyecto:** abre PowerShell en la carpeta raíz antes de ejecutar `scripts/build.ps1`.
- **No se puede descargar la imagen:** revisa la conexión a Internet y vuelve a ejecutar el comando; la imagen se descarga la primera vez.
- **La página no carga WASM:** comprueba que el contenedor del servidor siga activo y que `solucion/calculator.wasm` se haya generado.
- **Git no permite subir cambios:** verifica que GitHub esté autenticado en Windows y que tengas permiso de escritura en el repositorio.
