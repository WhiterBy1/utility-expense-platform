-- FluxControl Database Schema
-- Create tables for utility expense management platform

-- Facturas table - stores all utility bills
CREATE TABLE IF NOT EXISTS facturas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  factura_id TEXT NOT NULL,
  tipo_servicio TEXT NOT NULL CHECK (tipo_servicio IN ('electricidad', 'agua_alcantarillado', 'gas', 'telecomunicaciones')),
  proveedor TEXT NOT NULL,
  cliente TEXT,
  codigo_cliente TEXT,
  direccion TEXT,
  estrato INTEGER CHECK (estrato BETWEEN 1 AND 6),
  
  -- Temporal
  periodo TEXT NOT NULL,
  fecha_emision DATE,
  fecha_vencimiento DATE,
  dias_para_vencer INTEGER,
  
  -- Medición
  medidor TEXT,
  lectura_anterior DECIMAL,
  lectura_actual DECIMAL,
  consumo_kwh DECIMAL,
  consumo_m3 DECIMAL,
  dias_facturados INTEGER,
  consumo_diario_promedio DECIMAL,
  consumo_historico JSONB,
  promedio_6_meses DECIMAL,
  
  -- Financiero
  costo_unitario_kwh DECIMAL,
  componentes_tarifarios JSONB,
  valor_consumo DECIMAL,
  subsidio DECIMAL,
  aporte_foes DECIMAL,
  costo_acueducto DECIMAL,
  costo_alcantarillado DECIMAL,
  costo_aseo DECIMAL,
  tasa_uso DECIMAL,
  tasa_retributiva DECIMAL,
  factor_correccion DECIMAL,
  total_a_pagar DECIMAL NOT NULL,
  
  -- Calidad (Electricidad)
  indicadores_calidad JSONB,
  circuito TEXT,
  grupo_calidad INTEGER,
  
  -- Análisis
  es_atipico BOOLEAN DEFAULT FALSE,
  valor_esperado DECIMAL,
  desviacion_porcentaje DECIMAL,
  justificado BOOLEAN,
  justificacion JSONB,
  
  -- Metadata
  archivo_url TEXT,
  fecha_carga TIMESTAMPTZ DEFAULT NOW(),
  raw_json JSONB,
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  UNIQUE(user_id, factura_id)
);

-- Alertas table
CREATE TABLE IF NOT EXISTS alertas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  factura_id UUID REFERENCES facturas(id) ON DELETE CASCADE,
  tipo TEXT NOT NULL CHECK (tipo IN ('atipico', 'vencimiento', 'prediccion', 'tendencia')),
  titulo TEXT NOT NULL,
  descripcion TEXT,
  severidad TEXT NOT NULL CHECK (severidad IN ('info', 'warning', 'critical')),
  leida BOOLEAN DEFAULT FALSE,
  resuelta BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Análisis AI table - stores AI-generated analysis
CREATE TABLE IF NOT EXISTS analisis_ai (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  tipo_analisis TEXT NOT NULL,
  periodo_inicio DATE,
  periodo_fin DATE,
  contenido TEXT NOT NULL,
  datos_estadisticos JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Dashboards guardados
CREATE TABLE IF NOT EXISTS dashboards (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  nombre TEXT NOT NULL,
  configuracion JSONB NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Configuración de usuario
CREATE TABLE IF NOT EXISTS user_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE,
  empresa_nombre TEXT,
  direccion TEXT,
  metodo_deteccion_atipicos TEXT DEFAULT 'iqr',
  umbral_alertas DECIMAL DEFAULT 20,
  horizonte_prediccion INTEGER DEFAULT 3,
  notificaciones JSONB DEFAULT '{"atipicos": true, "vencimientos": true, "predicciones": true}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable Row Level Security
ALTER TABLE facturas ENABLE ROW LEVEL SECURITY;
ALTER TABLE alertas ENABLE ROW LEVEL SECURITY;
ALTER TABLE analisis_ai ENABLE ROW LEVEL SECURITY;
ALTER TABLE dashboards ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_settings ENABLE ROW LEVEL SECURITY;

-- RLS Policies for facturas
CREATE POLICY "Users can view their own facturas" ON facturas FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their own facturas" ON facturas FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own facturas" ON facturas FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their own facturas" ON facturas FOR DELETE USING (auth.uid() = user_id);

-- RLS Policies for alertas
CREATE POLICY "Users can view their own alertas" ON alertas FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their own alertas" ON alertas FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own alertas" ON alertas FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their own alertas" ON alertas FOR DELETE USING (auth.uid() = user_id);

-- RLS Policies for analisis_ai
CREATE POLICY "Users can view their own analisis_ai" ON analisis_ai FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their own analisis_ai" ON analisis_ai FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own analisis_ai" ON analisis_ai FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their own analisis_ai" ON analisis_ai FOR DELETE USING (auth.uid() = user_id);

-- RLS Policies for dashboards
CREATE POLICY "Users can view their own dashboards" ON dashboards FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their own dashboards" ON dashboards FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own dashboards" ON dashboards FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their own dashboards" ON dashboards FOR DELETE USING (auth.uid() = user_id);

-- RLS Policies for user_settings
CREATE POLICY "Users can view their own settings" ON user_settings FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their own settings" ON user_settings FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own settings" ON user_settings FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their own settings" ON user_settings FOR DELETE USING (auth.uid() = user_id);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_facturas_user_id ON facturas(user_id);
CREATE INDEX IF NOT EXISTS idx_facturas_tipo_servicio ON facturas(tipo_servicio);
CREATE INDEX IF NOT EXISTS idx_facturas_periodo ON facturas(periodo);
CREATE INDEX IF NOT EXISTS idx_facturas_fecha_vencimiento ON facturas(fecha_vencimiento);
CREATE INDEX IF NOT EXISTS idx_alertas_user_id ON alertas(user_id);
CREATE INDEX IF NOT EXISTS idx_alertas_leida ON alertas(leida);


-- Tabla para vincular números de WhatsApp con usuarios
CREATE TABLE IF NOT EXISTS whatsapp_links (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  phone_number VARCHAR(20) NOT NULL UNIQUE,
  verified BOOLEAN DEFAULT FALSE,
  verification_code VARCHAR(6),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  last_used_at TIMESTAMPTZ
);

-- Índice para búsqueda rápida por teléfono
CREATE INDEX idx_whatsapp_phone ON whatsapp_links(phone_number);

-- RLS
ALTER TABLE whatsapp_links ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own whatsapp links" ON whatsapp_links
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own whatsapp links" ON whatsapp_links
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Política para que n8n pueda buscar por teléfono (usando service_role)
CREATE POLICY "Service can lookup by phone" ON whatsapp_links
  FOR SELECT USING (TRUE);


-- =============================================
-- INTEGRACIÓN DE MENSAJERÍA (WhatsApp/Telegram)
-- =============================================

-- Tabla unificada para vincular cuentas de mensajería
CREATE TABLE IF NOT EXISTS messaging_accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  platform TEXT NOT NULL CHECK (platform IN ('whatsapp', 'telegram')),
  platform_user_id TEXT NOT NULL, -- chat_id de Telegram o phone de WhatsApp
  username TEXT, -- @username de Telegram
  verified BOOLEAN DEFAULT FALSE,
  verification_code TEXT,
  code_expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  last_message_at TIMESTAMPTZ,
  UNIQUE(platform, platform_user_id)
);

-- Log de archivos recibidos por mensajería
CREATE TABLE IF NOT EXISTS messaging_uploads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  messaging_account_id UUID REFERENCES messaging_accounts(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  file_name TEXT NOT NULL,
  file_type TEXT NOT NULL,
  file_size INTEGER,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'completed', 'failed')),
  error_message TEXT,
  facturas_created INTEGER DEFAULT 0,
  raw_content JSONB, -- JSON extraído antes de validar
  created_at TIMESTAMPTZ DEFAULT NOW(),
  processed_at TIMESTAMPTZ
);

-- =============================================
-- SISTEMA DE ANÁLISIS DE IA
-- =============================================

-- Cola de trabajos para el agente de IA
CREATE TABLE IF NOT EXISTS ai_analysis_queue (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'completed', 'failed')),
  trigger_type TEXT NOT NULL CHECK (trigger_type IN ('scheduled', 'manual', 'new_data', 'threshold')),
  priority INTEGER DEFAULT 5, -- 1-10, mayor = más urgente
  
  -- Contexto para el agente
  analysis_scope JSONB DEFAULT '{}', -- {tipo_servicio, fecha_desde, fecha_hasta, sede_ids}
  facturas_count INTEGER,
  
  -- Resultado
  result_id UUID REFERENCES analisis_ai(id),
  error_message TEXT,
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ
);

-- Expandir tabla analisis_ai para RAG
ALTER TABLE analisis_ai ADD COLUMN IF NOT EXISTS analysis_type TEXT DEFAULT 'general';
ALTER TABLE analisis_ai ADD COLUMN IF NOT EXISTS data_snapshot JSONB; -- Datos usados para el análisis
ALTER TABLE analisis_ai ADD COLUMN IF NOT EXISTS recommendations JSONB; -- Array de recomendaciones estructuradas
ALTER TABLE analisis_ai ADD COLUMN IF NOT EXISTS anomalies_detected JSONB; -- Anomalías encontradas
ALTER TABLE analisis_ai ADD COLUMN IF NOT EXISTS cost_insights JSONB; -- Insights de costos
ALTER TABLE analisis_ai ADD COLUMN IF NOT EXISTS model_used TEXT;
ALTER TABLE analisis_ai ADD COLUMN IF NOT EXISTS tokens_used INTEGER;

-- Vista para que el agente obtenga datos consolidados
CREATE OR REPLACE VIEW ai_analysis_data AS
SELECT 
  f.user_id,
  f.tipo_servicio,
  f.proveedor,
  DATE_TRUNC('month', f.fecha_emision) as mes,
  COUNT(*) as num_facturas,
  SUM(f.total_a_pagar) as total_gastado,
  SUM(COALESCE(f.consumo_kwh, f.consumo_m3, 0)) as total_consumo,
  AVG(f.total_a_pagar) as promedio_total,
  AVG(COALESCE(f.consumo_kwh, f.consumo_m3)) as promedio_consumo,
  AVG(CASE WHEN COALESCE(f.consumo_kwh, f.consumo_m3, 0) > 0 
      THEN f.total_a_pagar / COALESCE(f.consumo_kwh, f.consumo_m3) 
      ELSE NULL END) as precio_promedio_unidad,
  STDDEV(f.total_a_pagar) as stddev_total,
  STDDEV(COALESCE(f.consumo_kwh, f.consumo_m3)) as stddev_consumo,
  MIN(f.total_a_pagar) as min_total,
  MAX(f.total_a_pagar) as max_total,
  COUNT(CASE WHEN f.es_atipico THEN 1 END) as atipicos_count,
  COUNT(CASE WHEN f.justificado THEN 1 END) as atipicos_justificados
FROM facturas f
WHERE f.total_a_pagar > 0
GROUP BY f.user_id, f.tipo_servicio, f.proveedor, DATE_TRUNC('month', f.fecha_emision);

-- Índices
CREATE INDEX IF NOT EXISTS idx_messaging_accounts_platform ON messaging_accounts(platform, platform_user_id);
CREATE INDEX IF NOT EXISTS idx_messaging_accounts_user ON messaging_accounts(user_id);
CREATE INDEX IF NOT EXISTS idx_ai_queue_status ON ai_analysis_queue(status, priority DESC);
CREATE INDEX IF NOT EXISTS idx_ai_queue_user ON ai_analysis_queue(user_id);

-- RLS
ALTER TABLE messaging_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE messaging_uploads ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_analysis_queue ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage own messaging accounts" ON messaging_accounts
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Users can view own uploads" ON messaging_uploads
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Users can view own queue" ON ai_analysis_queue
  FOR ALL USING (auth.uid() = user_id);
