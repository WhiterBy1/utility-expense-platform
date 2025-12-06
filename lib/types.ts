export type TipoServicio = "electricidad" | "agua_alcantarillado" | "gas" | "telecomunicaciones"

export interface ComponentesTarifarios {
  g_generacion?: number
  t_transmision?: number
  d_distribucion?: number
  c_comercializacion?: number
  pr_perdidas?: number
  r_remuneracion?: number
}

export interface IndicadoresCalidad {
  diug?: number
  fiug?: number
  diu?: number
  fiu?: number
}

export interface Justificacion {
  causa?: string
  descripcion?: string
  fecha_evento?: string
  fecha_justificacion?: string
}

export interface Factura {
  id: string
  user_id: string
  factura_id: string
  tipo_servicio: TipoServicio
  proveedor: string
  cliente?: string
  codigo_cliente?: string
  direccion?: string
  estrato?: number
  periodo: string
  fecha_emision?: string
  fecha_vencimiento?: string
  dias_para_vencer?: number
  medidor?: string
  lectura_anterior?: number
  lectura_actual?: number
  consumo_kwh?: number
  consumo_m3?: number
  dias_facturados?: number
  consumo_diario_promedio?: number
  consumo_historico?: number[]
  promedio_6_meses?: number
  costo_unitario_kwh?: number
  componentes_tarifarios?: ComponentesTarifarios
  valor_consumo?: number
  subsidio?: number
  aporte_foes?: number
  costo_acueducto?: number
  costo_alcantarillado?: number
  costo_aseo?: number
  tasa_uso?: number
  tasa_retributiva?: number
  factor_correccion?: number
  total_a_pagar: number
  indicadores_calidad?: IndicadoresCalidad
  circuito?: string
  grupo_calidad?: number
  es_atipico?: boolean
  valor_esperado?: number
  desviacion_porcentaje?: number
  justificado?: boolean
  justificacion?: Justificacion
  archivo_url?: string
  fecha_carga?: string
  raw_json?: Record<string, unknown>
  created_at?: string
  updated_at?: string
}

export interface Alerta {
  id: string
  user_id: string
  factura_id?: string
  tipo: "atipico" | "vencimiento" | "prediccion" | "tendencia"
  titulo: string
  descripcion?: string
  severidad: "info" | "warning" | "critical"
  leida: boolean
  resuelta: boolean
  created_at: string
}

export interface AnalisisAI {
  id: string
  user_id: string
  tipo_analisis: string
  periodo_inicio?: string
  periodo_fin?: string
  contenido: string
  datos_estadisticos?: Record<string, unknown>
  created_at: string
}

export interface Dashboard {
  id: string
  user_id: string
  nombre: string
  configuracion: Record<string, unknown>
  created_at: string
  updated_at: string
}

export interface UserSettings {
  id: string
  user_id: string
  empresa_nombre?: string
  direccion?: string
  metodo_deteccion_atipicos: string
  umbral_alertas: number
  horizonte_prediccion: number
  notificaciones: {
    atipicos: boolean
    vencimientos: boolean
    predicciones: boolean
  }
  created_at: string
  updated_at: string
}

// JSON Schema for validation
export interface FacturaJSON {
  factura_id: string
  tipo_servicio: TipoServicio
  proveedor: string
  cliente?: string
  codigo_cliente?: string
  direccion?: string
  estrato?: number
  periodo: string
  fecha_emision?: string
  fecha_vencimiento?: string
  dias_para_vencer?: number
  medidor?: string
  lectura_anterior?: number
  lectura_actual?: number
  consumo_kwh?: number
  consumo_m3?: number
  dias_facturados?: number
  consumo_diario_promedio?: number
  consumo_historico?: number[]
  promedio_6_meses?: number
  costo_unitario_kwh?: number
  componentes_tarifarios?: ComponentesTarifarios
  valor_consumo?: number
  subsidio?: number
  aporte_foes?: number
  costo_acueducto?: number
  costo_alcantarillado?: number
  costo_aseo?: number
  tasa_uso?: number
  tasa_retributiva?: number
  factor_correccion?: number
  total_a_pagar: number
  indicadores_calidad?: IndicadoresCalidad
  circuito?: string
  grupo_calidad?: number
  es_atipico?: boolean
  valor_esperado?: number
  desviacion_porcentaje?: number
  justificado?: boolean | null
  archivo_url?: string
  fecha_carga?: string
}

export const SERVICE_COLORS: Record<TipoServicio, { primary: string; secondary: string; bg: string }> = {
  electricidad: { primary: "#F59E0B", secondary: "#FCD34D", bg: "bg-amber-500/10" },
  agua_alcantarillado: { primary: "#3B82F6", secondary: "#93C5FD", bg: "bg-blue-500/10" },
  gas: { primary: "#EF4444", secondary: "#FCA5A5", bg: "bg-red-500/10" },
  telecomunicaciones: { primary: "#8B5CF6", secondary: "#C4B5FD", bg: "bg-violet-500/10" },
}

export const SERVICE_LABELS: Record<TipoServicio, string> = {
  electricidad: "Electricidad",
  agua_alcantarillado: "Agua",
  gas: "Gas",
  telecomunicaciones: "Telecomunicaciones",
}

export const SERVICE_ICONS: Record<TipoServicio, string> = {
  electricidad: "Zap",
  agua_alcantarillado: "Droplets",
  gas: "Flame",
  telecomunicaciones: "Wifi",
}
