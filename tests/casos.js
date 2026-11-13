const fs = require('node:fs');
const path = require('node:path');
const { Worker, isMainThread, parentPort, workerData } = require('node:worker_threads');

function createExports(wasmPath) {
  const bytes = fs.readFileSync(wasmPath);
  const wasmModule = new WebAssembly.Module(bytes);
  const imports = WebAssembly.Module.imports(wasmModule);
  if (imports.length !== 0) {
    throw new Error(`el módulo requiere imports: ${JSON.stringify(imports)}`);
  }
  return new WebAssembly.Instance(wasmModule).exports;
}

function workerMain() {
  try {
    const exports = createExports(workerData.wasmPath);
    parentPort.postMessage({ type: 'ready' });
    parentPort.once('message', () => {
      try {
        parentPort.postMessage({ type: 'result', actual: exports.factorial(1e9) });
      } catch (error) {
        parentPort.postMessage({ type: 'error', message: error.message });
      }
    });
  } catch (error) {
    parentPort.postMessage({ type: 'error', message: error.message });
  }
}

function factorialWithDeadline(wasmPath) {
  return new Promise((resolve) => {
    const worker = new Worker(__filename, { workerData: { wasmPath } });
    let settled = false;
    let startupTimer;
    let executionTimer;

    const finish = (result) => {
      if (settled) return;
      settled = true;
      clearTimeout(startupTimer);
      clearTimeout(executionTimer);
      worker.terminate().finally(() => resolve(result));
    };

    startupTimer = setTimeout(() => {
      finish({ error: 'el worker no pudo cargar el módulo en 5 segundos' });
    }, 5000);

    worker.on('message', (message) => {
      if (message.type === 'ready') {
        clearTimeout(startupTimer);
        executionTimer = setTimeout(() => finish({ timeout: true }), 1000);
        worker.postMessage({ type: 'run' });
      } else if (message.type === 'result') {
        finish({ actual: message.actual });
      } else if (message.type === 'error') {
        finish({ error: message.message });
      }
    });

    worker.on('error', (error) => finish({ error: error.message }));
    worker.on('exit', (code) => {
      if (!settled) finish({ error: `el worker terminó inesperadamente (código ${code})` });
    });
  });
}

function matches(actual, expected) {
  if (Number.isNaN(expected)) return Number.isNaN(actual);
  if (!Number.isFinite(expected)) return actual === expected;
  return Number.isFinite(actual) && Math.abs(actual - expected) <= Math.max(1, Math.abs(expected)) * 1e-12;
}

async function runSuite() {
  const wasmPath = path.resolve(process.argv[2] || 'wasm/calculator.wasm');
  let exports;
  try {
    exports = createExports(wasmPath);
  } catch (error) {
    console.error(`ERROR: no se pudo cargar ${wasmPath}: ${error.message}`);
    process.exitCode = 1;
    return;
  }

  const cases = [
    ['CP-01 Suma básica 15.5 + 4.5', () => exports.sumar(15.5, 4.5), 20],
    ['CP-02 División por cero 8 / 0', () => exports.dividir(8, 0), Infinity],
    ['CP-03 Indeterminación 0 / 0', () => exports.dividir(0, 0), NaN],
    ['CP-04 Raíz de positivo sqrt(144)', () => exports.raiz_cuadrada(144), 12],
    ['CP-05 Raíz de decimal sqrt(0.25)', () => exports.raiz_cuadrada(0.25), 0.5],
    ['CP-06 Raíz de cero sqrt(0)', () => exports.raiz_cuadrada(0), 0],
    ['CP-07 Raíz de negativo sqrt(-9)', () => exports.raiz_cuadrada(-9), NaN],
    ['CP-08 Factorial de cero 0!', () => exports.factorial(0), 1],
    ['CP-09 Factorial de negativo (-4)!', () => exports.factorial(-4), NaN],
    ['CP-10 Factorial de decimal 5.5!', () => exports.factorial(5.5), NaN],
    ['CP-11 Factorial límite 170!', () => exports.factorial(170), 7.257415615307994e306],
    ['CP-12 Factorial overflow 171!', () => exports.factorial(171), Infinity],
    ['CP-13 Potencia cero 50^0', () => exports.potencia(50, 0), 1],
    ['CP-14 Potencia negativa 0.5^-2', () => exports.potencia(0.5, -2), 4],
    ['CP-15 Base negativa y exponente decimal (-4)^0.5', () => exports.potencia(-4, 0.5), NaN],
    ['CP-16 Factorial entrada enorme 1000000000!', () => factorialWithDeadline(wasmPath), Infinity]
  ];

  let failed = 0;
  for (const [label, run, expected] of cases) {
    try {
      const result = await run();
      if (result?.timeout) {
        console.log(`FAIL ${label}: excedió el límite de 1 segundo; posible bucle sin corte para n > 170.`);
        failed++;
        continue;
      }
      if (result?.error) {
        console.log(`FAIL ${label}: ${result.error}`);
        failed++;
        continue;
      }
      const actual = result && Object.hasOwn(result, 'actual') ? result.actual : result;
      const ok = matches(actual, expected);
      console.log(`${ok ? 'PASS' : 'FAIL'} ${label}: esperado=${String(expected)}, obtenido=${String(actual)}`);
      if (!ok) failed++;
    } catch (error) {
      console.log(`FAIL ${label}: ${error.message}`);
      failed++;
    }
  }

  console.log(`\n${cases.length - failed}/${cases.length} casos aprobados`);
  process.exitCode = failed === 0 ? 0 : 1;
}

if (isMainThread) {
  runSuite().catch((error) => {
    console.error(`ERROR: ${error.message}`);
    process.exitCode = 1;
  });
} else {
  workerMain();
}
