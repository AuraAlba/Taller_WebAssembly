/**
 * ====================================================================
 * TALLER PRÁCTICO DE WEBASSEMBLY - CALCULADORA CIENTÍFICA
 * ====================================================================
 * Archivo: app.js
 * Descripción: Capa de interfaz de usuario y orquestación en JavaScript.
 *              Gestiona los eventos del DOM, la máquina de estados de la
 *              calculadora y la comunicación con el módulo WebAssembly.
 * ====================================================================
 */

// Estado global de la calculadora
const state = {
  currentOperand: '0',
  previousOperand: '',
  operation: null,
  resetDisplay: false,
  wasmExports: null,
  isWasmReady: false
};

// Referencias a elementos del DOM
const elements = {
  currentOperandText: document.getElementById('current-operand'),
  previousOperandText: document.getElementById('previous-operand'),
  wasmStatusCard: document.getElementById('wasm-status-card'),
  wasmStatusText: document.getElementById('wasm-status-text'),
  logConsole: document.getElementById('log-console'),
  functionsList: document.getElementById('functions-list'),
  benchOperation: document.getElementById('bench-operation'),
  btnRunBenchmark: document.getElementById('btn-run-benchmark'),
  benchJsTime: document.getElementById('bench-js-time'),
  benchWasmTime: document.getElementById('bench-wasm-time')
};

/* ====================================================================
 * 1. INICIALIZACIÓN Y CARGA DE WEBASSEMBLY
 * ==================================================================== */

async function cargarWebAssembly() {
  try {
    agregarLog('Buscando primero solucion/calculator.wasm y luego wasm/calculator.wasm...', 'system');

    const wasmCandidates = ['solucion/calculator.wasm', 'wasm/calculator.wasm'];
    let wasmModule;
    let wasmPath;
    let lastError;

    for (const candidate of wasmCandidates) {
      try {
        let candidateModule;

        if (WebAssembly.instantiateStreaming) {
          try {
            const response = await fetch(candidate);
            if (!response.ok) {
              throw new Error(`No se pudo obtener ${candidate}. Código HTTP: ${response.status}`);
            }
            candidateModule = await WebAssembly.instantiateStreaming(response);
          } catch (streamError) {
            console.warn(`instantiateStreaming falló para ${candidate}; se probará ArrayBuffer.`, streamError);
          }
        }

        if (!candidateModule) {
          const response = await fetch(candidate);
          if (!response.ok) {
            throw new Error(`No se pudo obtener ${candidate}. Código HTTP: ${response.status}`);
          }
          const bytes = await response.arrayBuffer();
          candidateModule = await WebAssembly.instantiate(bytes);
        }

        const candidateExports = candidateModule.instance.exports;
        const requiredFunctions = ['sumar', 'restar', 'multiplicar', 'dividir', 'potencia', 'raiz_cuadrada', 'factorial'];
        const missingFunctions = requiredFunctions.filter((name) =>
          typeof (candidateExports[name] || candidateExports[`_${name}`]) !== 'function'
        );
        if (missingFunctions.length > 0) {
          throw new Error(`Faltan funciones exportadas: ${missingFunctions.join(', ')}`);
        }

        wasmModule = candidateModule;
        wasmPath = candidate;
        break;
      } catch (error) {
        lastError = error;
        console.warn(`No se pudo cargar ${candidate}; se intentará el siguiente módulo.`, error);
      }
    }

    if (!wasmModule) {
      throw lastError || new Error('No se pudo cargar ningún módulo WebAssembly.');
    }

    const rawExports = wasmModule.instance.exports;

    // Normalizador de nombres de funciones:
    // Emscripten puede anteponer un guion bajo '_' a los símbolos de C.
    // Esta función auxiliar permite invocarlas con o sin guion bajo.
    state.wasmExports = {
      sumar: rawExports.sumar || rawExports._sumar,
      restar: rawExports.restar || rawExports._restar,
      multiplicar: rawExports.multiplicar || rawExports._multiplicar,
      dividir: rawExports.dividir || rawExports._dividir,
      potencia: rawExports.potencia || rawExports._potencia,
      raiz_cuadrada: rawExports.raiz_cuadrada || rawExports._raiz_cuadrada,
      factorial: rawExports.factorial || rawExports._factorial
    };

    state.isWasmReady = true;

    // Actualizar interfaz
    elements.wasmStatusCard.className = 'status-card status-ready';
    elements.wasmStatusText.textContent = 'Módulo WASM Activo y Conectado';
    agregarLog(`Módulo WebAssembly cargado desde ${wasmPath}.`, 'wasm');

    actualizarListaFunciones();

  } catch (error) {
    console.error('Error al inicializar WebAssembly:', error);
    state.isWasmReady = false;
    elements.wasmStatusCard.className = 'status-card status-error';
    elements.wasmStatusText.textContent = 'Error al cargar WASM';
    agregarLog(`Error crítico: ${error.message}`, 'error');
    agregarLog('Asegúrate de ejecutar la app desde un servidor local (HTTP) y no file://', 'warn');
  }
}

/**
 * Actualiza el panel visual que muestra cuáles funciones están disponibles
 * y cuáles están pendientes de implementar por el estudiante.
 */
function actualizarListaFunciones() {
  if (!state.wasmExports) return;

  const fnItems = elements.functionsList.querySelectorAll('li');
  fnItems.forEach(item => {
    const fnName = item.getAttribute('data-fn');
    const fn = state.wasmExports[fnName];
    const statusSpan = item.querySelector('.tag-status');

    if (typeof fn === 'function') {
      // Prueba de verificación para funciones pendientes
      if (['potencia', 'raiz_cuadrada', 'factorial'].includes(fnName)) {
        // En el proyecto base, estas funciones devuelven 0.0 por defecto
        const testVal = fn(2, 3);
        if (testVal === 0.0) {
          statusSpan.className = 'tag-status tag-pending';
          statusSpan.textContent = 'Stub (0.0) - Completar Act. 2';
        } else {
          statusSpan.className = 'tag-status tag-ready';
          statusSpan.textContent = 'Implementada y Activa';
        }
      } else {
        statusSpan.className = 'tag-status tag-ready';
        statusSpan.textContent = 'Exportada y Lista';
      }
    } else {
      statusSpan.className = 'tag-status tag-pending';
      statusSpan.textContent = 'No exportada';
    }
  });
}

function agregarLog(mensaje, tipo = 'system') {
  const entry = document.createElement('div');
  entry.className = `log-entry log-${tipo}`;
  const timestamp = new Date().toLocaleTimeString();
  entry.textContent = `[${timestamp}] ${mensaje}`;
  elements.logConsole.appendChild(entry);
  elements.logConsole.scrollTop = elements.logConsole.scrollHeight;
}


/* ====================================================================
 * 2. LÓGICA DE LA CALCULADORA (INTERFAZ Y MÁQUINA DE ESTADOS)
 * ==================================================================== */

function actualizarPantalla() {
  elements.currentOperandText.textContent = state.currentOperand;
  if (state.operation != null) {
    const simbolo = obtenerSimboloOperacion(state.operation);
    elements.previousOperandText.textContent = `${state.previousOperand} ${simbolo}`;
  } else {
    elements.previousOperandText.textContent = state.previousOperand;
  }
}

function obtenerSimboloOperacion(op) {
  switch (op) {
    case 'sumar': return '+';
    case 'restar': return '−';
    case 'multiplicar': return '×';
    case 'dividir': return '÷';
    case 'potencia': return '^';
    default: return op;
  }
}

function agregarNumero(numero) {
  if (state.resetDisplay) {
    state.currentOperand = '';
    state.resetDisplay = false;
  }
  if (numero === '.' && state.currentOperand.includes('.')) return;
  if (state.currentOperand === '0' && numero !== '.') {
    state.currentOperand = numero.toString();
  } else {
    state.currentOperand = state.currentOperand.toString() + numero.toString();
  }
  actualizarPantalla();
}

function alternarSigno() {
  if (state.currentOperand === '0' || state.currentOperand === '') return;
  state.currentOperand = (parseFloat(state.currentOperand) * -1).toString();
  actualizarPantalla();
}

function seleccionarOperacionBinaria(operacion) {
  if (!state.isWasmReady) {
    alert('El módulo WebAssembly no está listo.');
    return;
  }
  if (state.currentOperand === '') return;
  if (state.previousOperand !== '') {
    ejecutarCalculo();
  }
  state.operation = operacion;
  state.previousOperand = state.currentOperand;
  state.resetDisplay = true;
  actualizarPantalla();
}

function limpiarTodo() {
  state.currentOperand = '0';
  state.previousOperand = '';
  state.operation = null;
  state.resetDisplay = false;
  actualizarPantalla();
}

function borrarEntrada() {
  state.currentOperand = '0';
  actualizarPantalla();
}


/* ====================================================================
 * 3. PUENTE DE COMUNICACIÓN CON WEBASSEMBLY
 * ==================================================================== */

function ejecutarCalculo() {
  if (!state.isWasmReady || state.operation == null || state.previousOperand === '') {
    return;
  }

  const prev = parseFloat(state.previousOperand);
  const current = parseFloat(state.currentOperand);

  if (isNaN(prev) || isNaN(current)) return;

  let resultado;
  const op = state.operation;

  switch (op) {
    case 'sumar':
      resultado = state.wasmExports.sumar(prev, current);
      agregarLog(`WASM: sumar(${prev}, ${current}) => ${resultado}`, 'wasm');
      break;

    case 'restar':
      resultado = state.wasmExports.restar(prev, current);
      agregarLog(`WASM: restar(${prev}, ${current}) => ${resultado}`, 'wasm');
      break;

    case 'multiplicar':
      resultado = state.wasmExports.multiplicar(prev, current);
      agregarLog(`WASM: multiplicar(${prev}, ${current}) => ${resultado}`, 'wasm');
      break;

    case 'dividir':
      resultado = state.wasmExports.dividir(prev, current);
      agregarLog(`WASM: dividir(${prev}, ${current}) => ${resultado}`, 'wasm');
      break;

    case 'potencia':
      /* ================================================================
       * TODO: Actividad 3.1 - Conectar Potencia
       * 1. Verifica si state.wasmExports.potencia existe.
       * 2. Llama a state.wasmExports.potencia(prev, current).
       * 3. Asigna el valor a 'resultado' y registra el log.
       * ================================================================ */
      alert('Actividad 3.1 pendiente: conectar potencia con WebAssembly.');
      return;

    default:
      return;
  }

  state.currentOperand = formatearResultado(resultado);
  state.operation = null;
  state.previousOperand = '';
  state.resetDisplay = true;
  actualizarPantalla();
}

function ejecutarOperacionCientifica(tipo) {
  if (!state.isWasmReady) {
    alert('El módulo WebAssembly no está listo.');
    return;
  }

  const valor = parseFloat(state.currentOperand);
  if (isNaN(valor)) return;

  let resultado;

  if (tipo === 'sqrt') {
    /* ================================================================
     * TODO: Actividad 3.2 - Conectar Raíz Cuadrada
     * 1. Verifica si state.wasmExports.raiz_cuadrada existe.
     * 2. Llama a state.wasmExports.raiz_cuadrada(valor).
     * 3. Asigna a 'resultado', muestra la traza en agregarLog() y
     *    guarda state.previousOperand = `√(${valor})`.
     * ================================================================ */
    alert('Actividad 3.2 pendiente: conectar raiz_cuadrada con WebAssembly.');
    return;

  } else if (tipo === 'factorial') {
    /* ================================================================
     * TODO: Actividad 3.3 - Conectar Factorial
     * 1. Verifica si state.wasmExports.factorial existe.
     * 2. Llama a state.wasmExports.factorial(valor).
     * 3. Asigna a 'resultado', muestra la traza en agregarLog() y
     *    guarda state.previousOperand = `${valor}!`.
     * ================================================================ */
    alert('Actividad 3.3 pendiente: conectar factorial con WebAssembly.');
    return;
  }

  state.currentOperand = formatearResultado(resultado);
  state.operation = null;
  state.resetDisplay = true;
  actualizarPantalla();
}

function formatearResultado(numero) {
  if (Number.isNaN(numero)) return 'Error: Indefinido';
  if (!Number.isFinite(numero)) return 'Error: Infinito';
  
  const redondeado = parseFloat(numero.toPrecision(12));
  return redondeado.toString();
}


/* ====================================================================
 * 4. ACTIVIDAD 5: ANÁLISIS COMPARATIVO DE RENDIMIENTO (BENCHMARK ROBUSTO)
 * ==================================================================== */

// Implementaciones de referencia en JavaScript
const jsMath = {
  sumar: (a, b) => a + b,
  factorial: (n) => {
    // Validación estricta equivalente a C: rechazar negativos y decimales
    if (n < 0 || Math.floor(n) !== n) return NaN;
    if (n > 170) return Infinity;
    if (n === 0 || n === 1) return 1;
    let res = 1;
    for (let i = 2; i <= n; i++) {
      res *= i;
    }
    return res;
  }
};

/**
 * Benchmark:
 * 1. Fase de calentamiento (warm-up) para estabilizar el JIT y la frecuencia de la CPU.
 * 2. 5 corridas independientes de millones de operaciones: con pocas iteraciones el
 *    tiempo total es de 1-3 ms y queda dentro del ruido y de la resolución reducida de
 *    performance.now() en los navegadores.
 * 3. Argumentos que cambian en cada iteración, para que el motor no pueda precalcular
 *    ni sacar fuera del bucle el resultado.
 * 4. El resultado se acumula en 'sink' y se usa al final, para que el motor no elimine
 *    el bucle por considerarlo código muerto.
 * 5. Promedio aritmético y rango (mín-máx) de las corridas.
 */
function ejecutarBenchmark() {
  if (!state.isWasmReady) {
    alert('WebAssembly debe estar listo para ejecutar el benchmark.');
    return;
  }

  const operacion = elements.benchOperation.value;
  const iteracionesPorCorrida = 2000000;
  const numCorridas = 5;
  const iteracionesWarmup = 200000;

  // Operaciones a medir: argumentos variables en cada iteración
  const ops = {
    sumar: {
      js: (i) => jsMath.sumar(i, i + 1),
      wasm: (i) => state.wasmExports.sumar(i, i + 1)
    },
    factorial: {
      // n varía entre 10 y 20 en cada iteración
      js: (i) => jsMath.factorial(10 + (i % 11)),
      wasm: (i) => state.wasmExports.factorial(10 + (i % 11))
    }
  };
  const op = ops[operacion];
  if (!op) return;

  // Comprobación de equivalencia: si la función de C sigue siendo el stub (0.0)
  // o está mal implementada, comparar tiempos no tiene sentido.
  for (let i = 0; i < 11; i++) {
    if (op.js(i) !== op.wasm(i)) {
      agregarLog(`Benchmark cancelado: JS y WASM difieren (iteración ${i}: JS=${op.js(i)}, WASM=${op.wasm(i)}). Completa y recompila la Actividad 2.`, 'error');
      return;
    }
  }

  agregarLog(`--- Iniciando Benchmark: ${operacion} ---`, 'system');
  agregarLog(`Calentamiento: ${iteracionesWarmup.toLocaleString()} ops | Mediciones: ${numCorridas} corridas de ${iteracionesPorCorrida.toLocaleString()} ops`, 'system');

  elements.benchJsTime.textContent = 'Calentando motor...';
  elements.benchWasmTime.textContent = 'Calentando motor...';

  // Permitir refresco del DOM antes del bloqueo síncrono del CPU
  setTimeout(() => {
    let sink = 0; // consume los resultados (evita eliminación de código muerto)

    const medir = (fn) => {
      for (let i = 0; i < iteracionesWarmup; i++) sink += fn(i);
      const tiempos = [];
      for (let c = 0; c < numCorridas; c++) {
        const t0 = performance.now();
        for (let i = 0; i < iteracionesPorCorrida; i++) sink += fn(i);
        tiempos.push(performance.now() - t0);
      }
      return tiempos;
    };

    const resumen = (t) => {
      const prom = t.reduce((a, b) => a + b, 0) / t.length;
      return { prom, min: Math.min(...t), max: Math.max(...t) };
    };

    const tiemposJs = medir(op.js);
    const tiemposWasm = medir(op.wasm);
    const rJs = resumen(tiemposJs);
    const rWasm = resumen(tiemposWasm);

    elements.benchJsTime.textContent = `${rJs.prom.toFixed(1)} ms (prom.)`;
    elements.benchWasmTime.textContent = `${rWasm.prom.toFixed(1)} ms (prom.)`;

    agregarLog(`JS (5 corridas): [${tiemposJs.map(t => t.toFixed(1) + 'ms').join(', ')}] => Prom: ${rJs.prom.toFixed(1)} ms (mín ${rJs.min.toFixed(1)} / máx ${rJs.max.toFixed(1)})`, 'system');
    agregarLog(`WASM (5 corridas): [${tiemposWasm.map(t => t.toFixed(1) + 'ms').join(', ')}] => Prom: ${rWasm.prom.toFixed(1)} ms (mín ${rWasm.min.toFixed(1)} / máx ${rWasm.max.toFixed(1)})`, 'wasm');
    agregarLog(`Suma de control (evita código muerto): ${sink.toExponential(3)}`, 'system');
  }, 50);
}


/* ====================================================================
 * 5. CONTROLADORES DE EVENTOS DEL DOM
 * ==================================================================== */

function configurarEventListeners() {
  document.querySelectorAll('[data-num]').forEach(btn => {
    btn.addEventListener('click', () => {
      agregarNumero(btn.getAttribute('data-num'));
    });
  });

  document.querySelectorAll('[data-operation]').forEach(btn => {
    btn.addEventListener('click', () => {
      seleccionarOperacionBinaria(btn.getAttribute('data-operation'));
    });
  });

  document.querySelectorAll('[data-action]').forEach(btn => {
    const action = btn.getAttribute('data-action');
    btn.addEventListener('click', () => {
      switch (action) {
        case 'clear-all':
          limpiarTodo();
          break;
        case 'clear-entry':
          borrarEntrada();
          break;
        case 'decimal':
          agregarNumero('.');
          break;
        case 'sign':
          alternarSigno();
          break;
        case 'equals':
          ejecutarCalculo();
          break;
        case 'power':
          seleccionarOperacionBinaria('potencia');
          break;
        case 'sqrt':
          ejecutarOperacionCientifica('sqrt');
          break;
        case 'factorial':
          ejecutarOperacionCientifica('factorial');
          break;
      }
    });
  });

  document.getElementById('btn-clear-log').addEventListener('click', () => {
    elements.logConsole.innerHTML = '';
  });

  elements.btnRunBenchmark.addEventListener('click', ejecutarBenchmark);

  window.addEventListener('keydown', e => {
    if ((e.key >= '0' && e.key <= '9') || e.key === '.') {
      agregarNumero(e.key);
    } else if (e.key === '+') {
      seleccionarOperacionBinaria('sumar');
    } else if (e.key === '-') {
      seleccionarOperacionBinaria('restar');
    } else if (e.key === '*') {
      seleccionarOperacionBinaria('multiplicar');
    } else if (e.key === '/') {
      e.preventDefault();
      seleccionarOperacionBinaria('dividir');
    } else if (e.key === 'Enter' || e.key === '=') {
      e.preventDefault();
      ejecutarCalculo();
    } else if (e.key === 'Escape') {
      limpiarTodo();
    } else if (e.key === 'Backspace') {
      borrarEntrada();
    }
  });
}

document.addEventListener('DOMContentLoaded', () => {
  configurarEventListeners();
  cargarWebAssembly();
});
