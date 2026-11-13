import fs from 'node:fs';
import path from 'node:path';

const wasmPath = path.resolve(process.argv[2] || 'wasm/calculator.wasm');
const bytes = fs.readFileSync(wasmPath);
const module = new WebAssembly.Module(bytes);
const imports = WebAssembly.Module.imports(module);
if (imports.length !== 0) {
  console.error(`ERROR: el módulo requiere imports: ${JSON.stringify(imports)}`);
  process.exit(1);
}
const instance = new WebAssembly.Instance(module);
const e = instance.exports;

const cases = [
  ['sumar 2 + 3', () => e.sumar(2, 3), 5],
  ['sumar negativos', () => e.sumar(-4, -6), -10],
  ['sumar decimal', () => e.sumar(1.25, 2.5), 3.75],
  ['restar', () => e.restar(9, 4), 5],
  ['restar negativo', () => e.restar(2, 7), -5],
  ['restar decimal', () => e.restar(4.5, 1.25), 3.25],
  ['multiplicar', () => e.multiplicar(3, 4), 12],
  ['multiplicar negativos', () => e.multiplicar(-3, 4), -12],
  ['multiplicar decimal', () => e.multiplicar(1.5, 2), 3],
  ['dividir', () => e.dividir(12, 3), 4],
  ['dividir por cero positivo', () => e.dividir(1, 0), Infinity],
  ['dividir cero por cero', () => e.dividir(0, 0), NaN],
  ['potencia entera', () => e.potencia(2, 10), 1024],
  ['potencia negativa', () => e.potencia(-4, 0.5), NaN],
  ['raíz cuadrada', () => e.raiz_cuadrada(81), 9],
  ['raíz negativa', () => e.raiz_cuadrada(-1), NaN],
  ['factorial', () => e.factorial(5), 120],
  ['factorial decimal', () => e.factorial(2.5), NaN],
];

let failed = 0;
for (const [label, run, expected] of cases) {
  const actual = run();
  const ok = Number.isNaN(expected) ? Number.isNaN(actual) : actual === expected;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${label}: esperado=${String(expected)}, obtenido=${String(actual)}`);
  if (!ok) failed++;
}
console.log(`\n${cases.length - failed}/${cases.length} casos aprobados`);
process.exitCode = failed === 0 ? 0 : 1;
