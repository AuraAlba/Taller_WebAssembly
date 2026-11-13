;; ====================================================================
;; TALLER PRÁCTICO DE WEBASSEMBLY - FORMATO WAT (WebAssembly Text)
;; ====================================================================
;; Archivo: calculator.wat
;; Este archivo representa la versión legible en texto (S-expressions)
;; del módulo binario calculator.wasm.
;; 
;; Observa cómo se definen las funciones, los tipos de parámetros,
;; y cómo opera la máquina de pila (stack machine) de WebAssembly.
;; ====================================================================

(module
  ;; Definición de tipos de funciones
  (type $t_binop (func (param f64 f64) (result f64)))
  (type $t_unop  (func (param f64) (result f64)))

  ;; Función sumar: toma dos f64 de la pila y deja el resultado
  (func $sumar (type $t_binop) (param $a f64) (param $b f64) (result f64)
    local.get $a
    local.get $b
    f64.add
  )

  ;; Función restar: $a - $b
  (func $restar (type $t_binop) (param $a f64) (param $b f64) (result f64)
    local.get $a
    local.get $b
    f64.sub
  )

  ;; Función multiplicar: $a * $b
  (func $multiplicar (type $t_binop) (param $a f64) (param $b f64) (result f64)
    local.get $a
    local.get $b
    f64.mul
  )

  ;; Función dividir: $a / $b
  (func $dividir (type $t_binop) (param $a f64) (param $b f64) (result f64)
    local.get $a
    local.get $b
    f64.div
  )

  ;; Operaciones científicas pendientes (Stubs que retornan 0.0 en el módulo base)
  (func $potencia (type $t_binop) (param $base f64) (param $exp f64) (result f64)
    f64.const 0.0
  )

  (func $raiz_cuadrada (type $t_unop) (param $num f64) (result f64)
    f64.const 0.0
  )

  (func $factorial (type $t_unop) (param $n f64) (result f64)
    f64.const 0.0
  )

  ;; Exportación de funciones hacia el entorno de JavaScript
  (export "sumar" (func $sumar))
  (export "restar" (func $restar))
  (export "multiplicar" (func $multiplicar))
  (export "dividir" (func $dividir))
  (export "potencia" (func $potencia))
  (export "raiz_cuadrada" (func $raiz_cuadrada))
  (export "factorial" (func $factorial))
)
