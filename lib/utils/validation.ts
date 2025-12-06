import type { FacturaJSON, TipoServicio } from "@/lib/types"

const VALID_TIPOS_SERVICIO: TipoServicio[] = ["electricidad", "agua_alcantarillado", "gas", "telecomunicaciones"]

export function validateFacturaJSON(data: unknown): { valid: boolean; errors: string[]; data?: FacturaJSON } {
  const errors: string[] = []

  if (!data || typeof data !== "object") {
    return { valid: false, errors: ["El archivo no contiene un objeto JSON válido"] }
  }

  const json = data as Record<string, unknown>

  // Required fields
  if (!json.factura_id || typeof json.factura_id !== "string") {
    errors.push("Campo requerido: factura_id (string)")
  }

  if (!json.tipo_servicio || !VALID_TIPOS_SERVICIO.includes(json.tipo_servicio as TipoServicio)) {
    errors.push(`Campo requerido: tipo_servicio debe ser uno de: ${VALID_TIPOS_SERVICIO.join(", ")}`)
  }

  if (!json.proveedor || typeof json.proveedor !== "string") {
    errors.push("Campo requerido: proveedor (string)")
  }

  if (!json.periodo || typeof json.periodo !== "string") {
    errors.push("Campo requerido: periodo (string, formato YYYY-MM)")
  }

  if (json.total_a_pagar === undefined || typeof json.total_a_pagar !== "number") {
    errors.push("Campo requerido: total_a_pagar (number)")
  }

  // Validate estrato if present
  if (json.estrato !== undefined && (typeof json.estrato !== "number" || json.estrato < 1 || json.estrato > 6)) {
    errors.push("Campo estrato debe ser un número entre 1 y 6")
  }

  // Validate consumo_historico if present
  if (json.consumo_historico !== undefined && !Array.isArray(json.consumo_historico)) {
    errors.push("Campo consumo_historico debe ser un array de números")
  }

  if (json.tipo_servicio === "electricidad" && json.consumo_kwh === undefined) {
    // Check for generic "consumo" field from some formats
    if (typeof json.consumo === "number") {
      json.consumo_kwh = json.consumo
    }
  } else if (json.tipo_servicio !== "electricidad" && json.consumo_m3 === undefined) {
    if (typeof json.consumo === "number") {
      json.consumo_m3 = json.consumo
    }
  }

  if (errors.length > 0) {
    return { valid: false, errors }
  }

  return { valid: true, errors: [], data: json as unknown as FacturaJSON }
}

export function parseFacturaForDB(json: FacturaJSON, userId: string): Record<string, unknown> {
  return {
    user_id: userId,
    factura_id: json.factura_id,
    tipo_servicio: json.tipo_servicio,
    proveedor: json.proveedor,
    cliente: json.cliente,
    codigo_cliente: json.codigo_cliente,
    direccion: json.direccion,
    estrato: json.estrato,
    periodo: json.periodo,
    fecha_emision: json.fecha_emision,
    fecha_vencimiento: json.fecha_vencimiento,
    dias_para_vencer: json.dias_para_vencer,
    medidor: json.medidor,
    lectura_anterior: json.lectura_anterior,
    lectura_actual: json.lectura_actual,
    consumo_kwh: json.consumo_kwh,
    consumo_m3: json.consumo_m3,
    dias_facturados: json.dias_facturados,
    consumo_diario_promedio: json.consumo_diario_promedio,
    consumo_historico: json.consumo_historico,
    promedio_6_meses: json.promedio_6_meses,
    costo_unitario_kwh: json.costo_unitario_kwh,
    componentes_tarifarios: json.componentes_tarifarios,
    valor_consumo: json.valor_consumo,
    subsidio: json.subsidio,
    aporte_foes: json.aporte_foes,
    costo_acueducto: json.costo_acueducto,
    costo_alcantarillado: json.costo_alcantarillado,
    costo_aseo: json.costo_aseo,
    tasa_uso: json.tasa_uso,
    tasa_retributiva: json.tasa_retributiva,
    factor_correccion: json.factor_correccion,
    total_a_pagar: json.total_a_pagar,
    indicadores_calidad: json.indicadores_calidad,
    circuito: json.circuito,
    grupo_calidad: json.grupo_calidad,
    es_atipico: json.es_atipico ?? false,
    valor_esperado: json.valor_esperado,
    desviacion_porcentaje: json.desviacion_porcentaje,
    justificado: json.justificado,
    archivo_url: json.archivo_url,
    raw_json: json,
  }
}
