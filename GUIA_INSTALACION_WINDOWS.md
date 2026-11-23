# Guía de Instalación y Configuración de Emscripten en Windows

**Asignatura:** Desarrollo de Software / Tecnologías Web  
**Entorno objetivo:** Windows 10 / Windows 11 (PowerShell y CMD)  
**Herramienta principal:** Emscripten SDK (`emsdk`)  

---

## 1. Planificación: ¿Qué instalar ANTES de la clase y qué hacer EN clase?

Para evitar saturar la red del aula y aprovechar el taller de 45 minutos, instala Emscripten antes de la sesión. El proceso se divide en dos fases:

```
[ANTES DE CLASE EN CASA]                        [DURANTE EL TALLER]
1. Instalar VS Code, Git y Python               1. Abrir terminal en el proyecto
2. Clonar emsdk (repositorio oficial)     -->   2. Habilitar ExecutionPolicy
3. Ejecutar 'install latest' (~1.5 GB)          3. Ejecutar 'emsdk_env.ps1'
4. Ejecutar 'activate latest'                   4. Compilar con .\scripts\build.ps1
```

> **AVISO IMPORTANTE PARA ESTUDIANTES:**  
> La descarga de Emscripten SDK contiene el compilador `Clang/LLVM`, herramientas binarias y utilidades que pesan aproximadamente **1.5 GB**. **No realices esta descarga con los datos móviles ni al inicio de la clase presencial.** Déjala instalada previamente en tu computadora portátil o de escritorio.

---

## 2. Prerrequisitos Previos (Instalar en casa)

Asegúrate de contar con los siguientes programas base antes de instalar Emscripten:

1. **Git para Windows:**
   - Descarga desde [git-scm.com](https://git-scm.com/).
   - Durante la instalación, puedes dejar todas las opciones por defecto.
   - Verifica en terminal: `git --version`.
2. **Python 3 (versión 3.10 o superior):**
   - Descarga desde [python.org](https://www.python.org/) o Microsoft Store.
   - **Crucial:** Marca la casilla **"Add python.exe to PATH"** en el instalador.
   - Verifica en terminal: `python --version`.
3. **Visual Studio Code:**
   - Descarga desde [code.visualstudio.com](https://code.visualstudio.com/).
   - Instala la extensión recomendada **"Live Server"** (de *Ritwick Dey*) para servir la aplicación vía HTTP.

---

## 3. Instalación de Emscripten SDK (`emsdk`) Paso a Paso

Abre una terminal de **PowerShell** (no es necesario ejecutar como Administrador, basta con tu usuario estándar) y sigue estos pasos:

### Paso 1: Clonar el repositorio oficial
Se recomienda ubicarlo en la raíz de tu disco (ej. `C:\emsdk`) o en tu carpeta de usuario para evitar problemas con rutas que contengan espacios o tildes:

```powershell
cd C:\
git clone https://github.com/emscripten-core/emsdk.git
cd C:\emsdk
```

*(Si no tienes permisos para escribir directamente en `C:\`, puedes hacerlo en tu carpeta de usuario ejecutando `cd $HOME; git clone https://github.com/emscripten-core/emsdk.git; cd emsdk`).*

### Paso 2: Descargar e instalar los paquetes del compilador
Ejecuta el script de instalación para obtener la última versión estable de Emscripten:

```powershell
.\emsdk.bat install latest
```
*Este proceso descargará el conjunto de herramientas LLVM/Clang preconfigurado para WebAssembly. Puede tardar entre 5 y 10 minutos dependiendo de tu velocidad de conexión.*

### Paso 3: Activar la versión descargada
Una vez concluida la instalación, asocia esta versión como la activa en tu sistema:

```powershell
.\emsdk.bat activate latest
```

---

## 4. Activación del Entorno en la Sesión de Clase (En cada terminal)

Emscripten no modifica el `PATH` global de Windows de forma permanente para no entrar en conflicto con otros compiladores (como GCC o Visual C++). Por ello, **cada vez que abras una nueva terminal en VS Code para compilar**, debes inicializar las variables de entorno de Emscripten.

### Opción A: En PowerShell (Recomendada)
1. Si es la primera vez que ejecutas scripts en esa sesión de PowerShell, permite la ejecución temporal de scripts locales:
   ```powershell
   Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
   ```
2. Ejecuta el script de entorno apuntando a tu ruta de instalación:
   ```powershell
   C:\emsdk\emsdk_env.ps1
   ```
   *(O si estás dentro de la carpeta `C:\emsdk`, simplemente: `.\emsdk_env.ps1`)*

### Opción B: En Símbolo del Sistema Clásico (CMD)
Si utilizas el CMD tradicional de Windows:
```cmd
C:\emsdk\emsdk_env.bat
```

---

## 5. Verificación de la Instalación

Para comprobar que el compilador está listo y accesible desde tu terminal, ejecuta:

```powershell
emcc -v
```

Deberás ver una respuesta similar a la siguiente:

```text
emcc (Emscripten gcc/clang-like replacement + linker emulating GNU ld) 3.1.x
clang version 18.x.x
Target: wasm32-unknown-emscripten
Thread model: posix
```

Si ves esa información, **tu entorno de compilación WebAssembly está 100% operativo**.

---

## 6. ¿Cómo compilar el proyecto del taller?

Cuando estés ubicado en la carpeta del proyecto de la calculadora (`Taller_WebAssembly`), asegúrate de haber ejecutado el Paso 4 en esa terminal y corre cualquiera de las siguientes alternativas:

1. **Mediante el script automatizado para PowerShell:**
   ```powershell
   .\scripts\build.ps1
   ```
2. **Mediante el script automatizado para CMD:**
   ```cmd
   scripts\build.bat
   ```
3. **Mediante la instrucción directa de Emscripten:**
   ```powershell
   emcc src/calculator.c -O3 --no-entry -s STANDALONE_WASM -s "EXPORTED_FUNCTIONS=['_sumar','_restar','_multiplicar','_dividir','_potencia','_raiz_cuadrada','_factorial']" -o solucion/calculator.wasm
   ```

### Explicación de los parámetros de compilación:
- `-O3`: Nivel de optimización máximo. Genera código WebAssembly con eliminación de código muerto y optimización de bucles.
- `--no-entry`: Informa al compilador que no existe una función `main()`, ya que estamos construyendo una librería de funciones exportables.
- `-s STANDALONE_WASM`: Genera exclusivamente el archivo binario `.wasm` independiente, sin generar archivos `.js` o `.html` pesados como intermediarios (*glue code*).
- `-s "EXPORTED_FUNCTIONS=..."`: Lista explícita de los símbolos de C que deben permanecer visibles y accesibles para JavaScript.

---

## 7. Preguntas Frecuentes y Diagnóstico de Errores en Windows

### Error 1: "No se puede cargar el archivo emsdk_env.ps1 porque la ejecución de scripts está deshabilitada..."
- **Causa:** Política de seguridad restrictiva predeterminada en PowerShell de Windows.
- **Solución:** Ejecuta en esa misma ventana de PowerShell:
  ```powershell
  Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
  ```
  Luego vuelve a ejecutar `.\emsdk_env.ps1`.

### Error 2: "El término 'emcc' no se reconoce como un cmdlet, función..."
- **Causa:** Abriste una nueva ventana de terminal en VS Code y no ejecutaste `emsdk_env.ps1`.
- **Solución:** Recuerda que las variables de entorno de Emscripten son volátiles por sesión de terminal. Ejecuta `C:\emsdk\emsdk_env.ps1` en la pestaña de terminal activa antes de compilar.

### Error 3: Al abrir `index.html` en el navegador, aparece "Error al cargar WASM"
- **Causa:** Abriste el archivo haciendo doble clic (`file:///C:/...`). Los navegadores bloquean peticiones locales `fetch()` por política de seguridad CORS.
- **Solución:** Abre el proyecto con la extensión **Live Server** de VS Code (clic derecho sobre `index.html` > *Open with Live Server*) o ejecuta `python -m http.server 8000` en la terminal.
