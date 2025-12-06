"use client"

import { useState, useMemo } from "react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { SERVICE_LABELS, SERVICE_COLORS, type Factura, type TipoServicio } from "@/lib/types"
import {
  calculateStatistics,
  formatCurrency,
  formatNumber,
  getConsumoValue,
  calculateTrend,
  detectOutliers,
  detectSignificantChanges,
} from "@/lib/utils/statistics"
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  Area,
  ComposedChart,
  Line,
  Legend,
  LineChart,
} from "recharts"
import {
  TrendingUp,
  TrendingDown,
  Minus,
  Activity,
  Calculator,
  PieChartIcon,
  AlertTriangle,
  FileText,
  CheckCircle,
  XCircle,
  DollarSign,
} from "lucide-react"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { createClient } from "@/lib/supabase/client"

interface StatisticsPanelProps {
  facturas: Factura[]
  onFacturaUpdate?: () => void
}

export function StatisticsPanel({ facturas, onFacturaUpdate }: StatisticsPanelProps) {
  const [service, setService] = useState<TipoServicio | "todos">("todos")
  const [variable, setVariable] = useState<"consumo" | "total">("total")
  const [selectedOutliers, setSelectedOutliers] = useState<Set<string>>(new Set())
  const [justificationDialog, setJustificationDialog] = useState<{
    open: boolean
    factura: Factura | null
  }>({ open: false, factura: null })
  const [justificationForm, setJustificationForm] = useState({
    causa: "",
    descripcion: "",
  })
  const [saving, setSaving] = useState(false)

  const filteredFacturas = service === "todos" ? facturas : facturas.filter((f) => f.tipo_servicio === service)

  const values = filteredFacturas
    .map((f) => (variable === "consumo" ? getConsumoValue(f) : f.total_a_pagar))
    .filter((v) => v != null && !isNaN(v) && v >= 0)

  const stats = calculateStatistics(values)
  const trend = calculateTrend(values)

  const outliersData = useMemo(() => {
    const allValues = filteredFacturas.map((f) => (variable === "consumo" ? getConsumoValue(f) : f.total_a_pagar))
    const outlierResults = detectOutliers(allValues, "iqr", 1.5)
    return outlierResults
      .map((result) => ({
        ...result,
        factura: filteredFacturas[result.index],
      }))
      .filter((item) => item.isOutlier && item.factura)
  }, [filteredFacturas, variable])

  const pricingAnalysis = useMemo(() => {
    const byProvider: Record<
      string,
      {
        proveedor: string
        servicio: TipoServicio
        periodos: Array<{
          periodo: string
          consumo: number
          valorSinSubsidio: number
          precioUnitario: number
          unidad: string
        }>
      }
    > = {}

    facturas.forEach((f) => {
      const key = `${f.proveedor}-${f.tipo_servicio}`
      if (!byProvider[key]) {
        byProvider[key] = {
          proveedor: f.proveedor,
          servicio: f.tipo_servicio,
          periodos: [],
        }
      }

      const consumo = getConsumoValue(f)
      if (consumo <= 0 || isNaN(consumo)) return

      // Calculate value without subsidy - ensure positive
      const subsidio = Math.abs(f.subsidio || 0)
      const valorSinSubsidio = f.total_a_pagar + subsidio

      if (valorSinSubsidio <= 0) return

      const precioUnitario = valorSinSubsidio / consumo

      const unidad =
        f.tipo_servicio === "electricidad"
          ? "kWh"
          : f.tipo_servicio === "gas"
            ? "m³"
            : f.tipo_servicio === "agua_alcantarillado"
              ? "m³"
              : "unidad"

      byProvider[key].periodos.push({
        periodo: f.periodo,
        consumo,
        valorSinSubsidio,
        precioUnitario,
        unidad,
      })
    })

    // Sort periods and calculate statistics
    return Object.values(byProvider)
      .map((provider) => {
        provider.periodos.sort((a, b) => a.periodo.localeCompare(b.periodo))
        const precios = provider.periodos.map((p) => p.precioUnitario).filter((p) => p > 0 && !isNaN(p))
        const precioStats = calculateStatistics(precios)

        const priceChanges = detectSignificantChanges(
          provider.periodos.map((p) => ({ periodo: p.periodo, value: p.precioUnitario })),
          1.5, // z-score threshold of 1.5 standard deviations
        )

        return {
          ...provider,
          precioPromedio: precioStats.media,
          precioMin: precioStats.minimo,
          precioMax: precioStats.maximo,
          desviacion: precioStats.desviacionEstandar,
          coefVariacion: precioStats.coeficienteVariacion,
          priceChanges,
        }
      })
      .filter((p) => p.periodos.length > 0 && p.precioPromedio > 0)
  }, [facturas])

  // Time series data - ensure positive values only
  const timeSeriesData = filteredFacturas
    .reduce(
      (acc, f) => {
        const existing = acc.find((d) => d.periodo === f.periodo)
        const value = variable === "consumo" ? getConsumoValue(f) : f.total_a_pagar
        if (value > 0 && !isNaN(value)) {
          if (existing) {
            existing.value += value
          } else {
            acc.push({ periodo: f.periodo, value })
          }
        }
        return acc
      },
      [] as Array<{ periodo: string; value: number }>,
    )
    .sort((a, b) => a.periodo.localeCompare(b.periodo))

  // Histogram data - ensure positive range
  const bins = 10
  const range = Math.max(stats.maximo - stats.minimo, 1)
  const binSize = range / bins
  const histogramData = Array.from({ length: bins }, (_, i) => {
    const start = Math.max(0, stats.minimo + i * binSize)
    const end = start + binSize
    const count = values.filter((v) => v >= start && v < end).length
    return {
      range: `${formatNumber(start, 0)}-${formatNumber(end, 0)}`,
      count,
      start,
    }
  })

  // Distribution by service (when "todos" is selected)
  const serviceDistribution =
    service === "todos"
      ? (Object.keys(SERVICE_LABELS) as TipoServicio[])
          .map((s) => {
            const serviceFacturas = facturas.filter((f) => f.tipo_servicio === s)
            const total = serviceFacturas.reduce((sum, f) => {
              const val = variable === "consumo" ? getConsumoValue(f) : f.total_a_pagar
              return sum + (val > 0 ? val : 0)
            }, 0)
            return { service: s, name: SERVICE_LABELS[s], value: total, color: SERVICE_COLORS[s].primary }
          })
          .filter((s) => s.value > 0)
      : []

  const TrendIcon = trend.trend === "up" ? TrendingUp : trend.trend === "down" ? TrendingDown : Minus
  const trendColor =
    trend.trend === "up" ? "text-red-500" : trend.trend === "down" ? "text-emerald-500" : "text-muted-foreground"

  const variableLabel = variable === "total" ? "Total a Pagar (COP)" : "Consumo"
  const variableUnit = variable === "total" ? "$" : service === "electricidad" ? "kWh" : "m³"

  const toggleOutlierSelection = (facturaId: string) => {
    const newSelected = new Set(selectedOutliers)
    if (newSelected.has(facturaId)) {
      newSelected.delete(facturaId)
    } else {
      newSelected.add(facturaId)
    }
    setSelectedOutliers(newSelected)
  }

  const selectAllOutliers = () => {
    if (selectedOutliers.size === outliersData.length) {
      setSelectedOutliers(new Set())
    } else {
      setSelectedOutliers(new Set(outliersData.map((o) => o.factura.id)))
    }
  }

  const saveJustification = async () => {
    if (!justificationDialog.factura) return

    setSaving(true)
    try {
      const supabase = createClient()

      const justificacion = {
        causa: justificationForm.causa,
        descripcion: justificationForm.descripcion,
        fecha_justificacion: new Date().toISOString(),
      }

      const { error } = await supabase
        .from("facturas")
        .update({
          justificado: true,
          justificacion,
          es_atipico: true,
        })
        .eq("id", justificationDialog.factura.id)

      if (error) throw error

      // Also resolve any related alert
      await supabase
        .from("alertas")
        .update({ resuelta: true })
        .eq("factura_id", justificationDialog.factura.id)
        .eq("tipo", "atipico")

      setJustificationDialog({ open: false, factura: null })
      setJustificationForm({ causa: "", descripcion: "" })
      onFacturaUpdate?.()
    } catch (error) {
      console.error("Error saving justification:", error)
      alert("Error al guardar la justificación")
    } finally {
      setSaving(false)
    }
  }

  const generatePDFReport = () => {
    const selectedFacturas = outliersData.filter((o) => selectedOutliers.has(o.factura.id)).map((o) => o.factura)

    if (selectedFacturas.length === 0) {
      alert("Selecciona al menos un valor atípico para generar el reporte")
      return
    }

    const reportContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Reporte de Valores Atípicos - FluxControl</title>
        <style>
          body { font-family: Arial, sans-serif; padding: 40px; color: #333; }
          h1 { color: #1a1a2e; border-bottom: 2px solid #3b82f6; padding-bottom: 10px; }
          h2 { color: #3b82f6; margin-top: 30px; }
          .summary { background: #f8fafc; padding: 20px; border-radius: 8px; margin: 20px 0; }
          .summary-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; }
          .summary-item { text-align: center; }
          .summary-value { font-size: 24px; font-weight: bold; color: #1a1a2e; }
          .summary-label { font-size: 12px; color: #666; }
          table { width: 100%; border-collapse: collapse; margin-top: 20px; }
          th, td { border: 1px solid #e2e8f0; padding: 12px; text-align: left; }
          th { background: #3b82f6; color: white; }
          tr:nth-child(even) { background: #f8fafc; }
          .footer { margin-top: 40px; text-align: center; font-size: 12px; color: #666; }
          .justified { background: #dcfce7; }
          .not-justified { background: #fef2f2; }
          @media print { body { padding: 20px; } }
        </style>
      </head>
      <body>
        <h1>Reporte de Valores Atípicos</h1>
        <p>Generado el ${new Date().toLocaleDateString("es-CO", { dateStyle: "full" })}</p>
        
        <div class="summary">
          <h2>Resumen</h2>
          <div class="summary-grid">
            <div class="summary-item">
              <div class="summary-value">${selectedFacturas.length}</div>
              <div class="summary-label">Atípicos Seleccionados</div>
            </div>
            <div class="summary-item">
              <div class="summary-value">${selectedFacturas.filter((f) => f.justificado).length}</div>
              <div class="summary-label">Justificados</div>
            </div>
            <div class="summary-item">
              <div class="summary-value">${selectedFacturas.filter((f) => !f.justificado).length}</div>
              <div class="summary-label">Sin Justificar</div>
            </div>
          </div>
        </div>

        <h2>Detalle de Atípicos</h2>
        <table>
          <thead>
            <tr>
              <th>Período</th>
              <th>Servicio</th>
              <th>Proveedor</th>
              <th>Valor</th>
              <th>Estado</th>
              <th>Justificación</th>
            </tr>
          </thead>
          <tbody>
            ${selectedFacturas
              .map((f) => {
                const valor = variable === "consumo" ? getConsumoValue(f) : f.total_a_pagar
                return `
                <tr class="${f.justificado ? "justified" : "not-justified"}">
                  <td>${f.periodo}</td>
                  <td>${SERVICE_LABELS[f.tipo_servicio]}</td>
                  <td>${f.proveedor || "N/A"}</td>
                  <td>${variable === "total" ? formatCurrency(valor) : formatNumber(valor)}</td>
                  <td>${f.justificado ? "Justificado" : "Pendiente"}</td>
                  <td>${f.justificacion?.causa || "-"}</td>
                </tr>
              `
              })
              .join("")}
          </tbody>
        </table>

        <div class="footer">
          <p>FluxControl - Plataforma de Gestión de Servicios Públicos</p>
        </div>
      </body>
      </html>
    `

    const printWindow = window.open("", "_blank")
    if (printWindow) {
      printWindow.document.write(reportContent)
      printWindow.document.close()
      printWindow.print()
    }
  }

  return (
    <div className="space-y-6">
      {/* Controls */}
      <div className="flex flex-wrap gap-4">
        <div className="w-48 space-y-2">
          <Label>Servicio</Label>
          <Select value={service} onValueChange={(v) => setService(v as TipoServicio | "todos")}>
            <SelectTrigger className="bg-secondary border-0">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="todos">Todos</SelectItem>
              {(Object.keys(SERVICE_LABELS) as TipoServicio[]).map((s) => (
                <SelectItem key={s} value={s}>
                  {SERVICE_LABELS[s]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="w-48 space-y-2">
          <Label>Variable</Label>
          <Select value={variable} onValueChange={(v) => setVariable(v as "consumo" | "total")}>
            <SelectTrigger className="bg-secondary border-0">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="total">Total a Pagar</SelectItem>
              <SelectItem value="consumo">Consumo</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Quick Stats Row */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
        <Card className="bg-card">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-primary/10 p-2">
                <Calculator className="h-4 w-4 text-primary" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">N (Observaciones)</p>
                <p className="text-xl font-bold">{stats.n}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-card">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-blue-500/10 p-2">
                <Activity className="h-4 w-4 text-blue-500" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Media</p>
                <p className="text-xl font-bold">
                  {variable === "total" ? formatCurrency(stats.media) : formatNumber(stats.media)}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-card">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-amber-500/10 p-2">
                <PieChartIcon className="h-4 w-4 text-amber-500" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Mediana</p>
                <p className="text-xl font-bold">
                  {variable === "total" ? formatCurrency(stats.mediana) : formatNumber(stats.mediana)}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-card">
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Coef. Variación</p>
            <p className="text-xl font-bold">
              {stats.n > 0 && stats.media > 0 ? `${(stats.coeficienteVariacion * 100).toFixed(1)}%` : "N/A"}
            </p>
          </CardContent>
        </Card>
        <Card className="bg-card">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">Tendencia</p>
                <p className="text-xl font-bold capitalize">
                  {trend.trend === "up" ? "Subiendo" : trend.trend === "down" ? "Bajando" : "Estable"}
                </p>
              </div>
              <TrendIcon className={`h-6 w-6 ${trendColor}`} />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts Grid */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Time Series */}
        <Card className="bg-card lg:col-span-2">
          <CardHeader>
            <CardTitle>Serie de Tiempo - {variableLabel}</CardTitle>
            <CardDescription>Evolución temporal de {variable === "total" ? "pagos" : "consumos"}</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={timeSeriesData}>
                  <defs>
                    <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#3B82F6" stopOpacity={0.3} />
                      <stop offset="100%" stopColor="#3B82F6" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#27272A" vertical={false} />
                  <XAxis
                    dataKey="periodo"
                    stroke="#71717A"
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                    label={{ value: "Período", position: "insideBottom", offset: -5, fill: "#71717A", fontSize: 11 }}
                  />
                  <YAxis
                    stroke="#71717A"
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                    domain={[0, "auto"]}
                    tickFormatter={(value) =>
                      variable === "total" ? `$${(value / 1000).toFixed(0)}k` : value.toFixed(0)
                    }
                    label={{ value: variableLabel, angle: -90, position: "insideLeft", fill: "#71717A", fontSize: 11 }}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#18181b",
                      border: "1px solid #27272A",
                      borderRadius: "8px",
                    }}
                    formatter={(value: number) => [
                      variable === "total" ? formatCurrency(value) : `${formatNumber(value)} ${variableUnit}`,
                      variableLabel,
                    ]}
                    labelFormatter={(label) => `Período: ${label}`}
                  />
                  <Legend />
                  <Area
                    type="monotone"
                    dataKey="value"
                    name={variableLabel}
                    stroke="#3B82F6"
                    fill="url(#colorValue)"
                    strokeWidth={2}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Histogram */}
        <Card className="bg-card">
          <CardHeader>
            <CardTitle>Distribución (Histograma)</CardTitle>
            <CardDescription>Frecuencia de valores de {variableLabel}</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={histogramData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#27272A" vertical={false} />
                  <XAxis
                    dataKey="range"
                    stroke="#71717A"
                    fontSize={10}
                    tickLine={false}
                    axisLine={false}
                    angle={-45}
                    textAnchor="end"
                    height={60}
                    label={{
                      value: `Rango de ${variable === "total" ? "Valor (COP)" : "Consumo"}`,
                      position: "insideBottom",
                      offset: -5,
                      fill: "#71717A",
                      fontSize: 11,
                    }}
                  />
                  <YAxis
                    stroke="#71717A"
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                    domain={[0, "auto"]}
                    label={{ value: "Frecuencia", angle: -90, position: "insideLeft", fill: "#71717A", fontSize: 11 }}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#18181b",
                      border: "1px solid #27272A",
                      borderRadius: "8px",
                    }}
                    formatter={(value: number) => [`${value} facturas`, "Frecuencia"]}
                  />
                  <Bar dataKey="count" name="Frecuencia" radius={[4, 4, 0, 0]}>
                    {histogramData.map((_, index) => (
                      <Cell key={`cell-${index}`} fill="#3B82F6" fillOpacity={0.8} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Service Distribution */}
        {serviceDistribution.length > 0 && (
          <Card className="bg-card">
            <CardHeader>
              <CardTitle>Distribución por Servicio</CardTitle>
              <CardDescription>Comparación de {variableLabel} entre servicios</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={serviceDistribution} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" stroke="#27272A" horizontal={false} />
                    <XAxis
                      type="number"
                      stroke="#71717A"
                      fontSize={12}
                      tickLine={false}
                      axisLine={false}
                      domain={[0, "auto"]}
                      tickFormatter={(value) =>
                        variable === "total" ? `$${(value / 1000).toFixed(0)}k` : value.toFixed(0)
                      }
                      label={{
                        value: variableLabel,
                        position: "insideBottom",
                        offset: -5,
                        fill: "#71717A",
                        fontSize: 11,
                      }}
                    />
                    <YAxis
                      type="category"
                      dataKey="name"
                      stroke="#71717A"
                      fontSize={12}
                      tickLine={false}
                      axisLine={false}
                      width={100}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#18181b",
                        border: "1px solid #27272A",
                        borderRadius: "8px",
                      }}
                      formatter={(value: number) => [
                        variable === "total" ? formatCurrency(value) : `${formatNumber(value)} ${variableUnit}`,
                        "Total",
                      ]}
                    />
                    <Bar dataKey="value" name="Total" radius={[0, 4, 4, 0]}>
                      {serviceDistribution.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Pricing Analysis */}
      <Card className="bg-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <DollarSign className="h-5 w-5 text-emerald-500" />
            Análisis de Precios por Unidad
          </CardTitle>
          <CardDescription>
            Precio por unidad de medida (kWh, m³) calculado a partir del valor sin subsidio dividido por el consumo
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {pricingAnalysis.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">
              No hay suficientes datos de consumo válidos para calcular precios unitarios
            </p>
          ) : (
            pricingAnalysis.map((provider) => (
              <div key={`${provider.proveedor}-${provider.servicio}`} className="space-y-4 border-b pb-6 last:border-0">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-semibold">{provider.proveedor}</h4>
                    <p className="text-sm text-muted-foreground">{SERVICE_LABELS[provider.servicio]}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-bold">
                      {formatCurrency(provider.precioPromedio)}/{provider.periodos[0]?.unidad || "unidad"}
                    </p>
                    <p className="text-xs text-muted-foreground">Precio promedio</p>
                  </div>
                </div>

                {/* Price Stats */}
                <div className="grid grid-cols-4 gap-4">
                  <div className="rounded-lg bg-secondary p-3">
                    <p className="text-xs text-muted-foreground">Mínimo</p>
                    <p className="font-semibold">{formatCurrency(provider.precioMin)}</p>
                  </div>
                  <div className="rounded-lg bg-secondary p-3">
                    <p className="text-xs text-muted-foreground">Máximo</p>
                    <p className="font-semibold">{formatCurrency(provider.precioMax)}</p>
                  </div>
                  <div className="rounded-lg bg-secondary p-3">
                    <p className="text-xs text-muted-foreground">Desviación Est.</p>
                    <p className="font-semibold">{formatCurrency(provider.desviacion)}</p>
                  </div>
                  <div className="rounded-lg bg-secondary p-3">
                    <p className="text-xs text-muted-foreground">Coef. Variación</p>
                    <p className="font-semibold">
                      {provider.coefVariacion > 0 ? `${(provider.coefVariacion * 100).toFixed(1)}%` : "N/A"}
                    </p>
                  </div>
                </div>

                {/* Price Chart - Fixed Y axis domain to start at 0 */}
                <div className="h-[200px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={provider.periodos}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#27272A" vertical={false} />
                      <XAxis
                        dataKey="periodo"
                        stroke="#71717A"
                        fontSize={10}
                        tickLine={false}
                        axisLine={false}
                        label={{
                          value: "Período",
                          position: "insideBottom",
                          offset: -5,
                          fill: "#71717A",
                          fontSize: 10,
                        }}
                      />
                      <YAxis
                        stroke="#71717A"
                        fontSize={12}
                        tickLine={false}
                        axisLine={false}
                        tickFormatter={(v) => `$${v.toFixed(0)}`}
                        domain={[0, "auto"]}
                        label={{
                          value: `Precio por ${provider.periodos[0]?.unidad || "unidad"} (COP)`,
                          angle: -90,
                          position: "insideLeft",
                          fill: "#71717A",
                          fontSize: 10,
                        }}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "#18181b",
                          border: "1px solid #27272A",
                          borderRadius: "8px",
                        }}
                        formatter={(
                          value: number,
                          name: string,
                          props: { payload?: { consumo?: number; valorSinSubsidio?: number } },
                        ) => {
                          const payload = props.payload
                          return [
                            <div key="tooltip" className="space-y-1">
                              <div>
                                {formatCurrency(value)}/{provider.periodos[0]?.unidad}
                              </div>
                              {payload?.consumo && (
                                <div className="text-xs text-muted-foreground">
                                  Consumo: {formatNumber(payload.consumo)} {provider.periodos[0]?.unidad}
                                </div>
                              )}
                              {payload?.valorSinSubsidio && (
                                <div className="text-xs text-muted-foreground">
                                  Valor sin subsidio: {formatCurrency(payload.valorSinSubsidio)}
                                </div>
                              )}
                            </div>,
                            "Precio Unitario",
                          ]
                        }}
                        labelFormatter={(label) => `Período: ${label}`}
                      />
                      <Line
                        type="monotone"
                        dataKey="precioUnitario"
                        stroke={SERVICE_COLORS[provider.servicio].primary}
                        strokeWidth={2}
                        dot={{ fill: SERVICE_COLORS[provider.servicio].primary, r: 4 }}
                        name={`Precio/${provider.periodos[0]?.unidad}`}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>

                {/* Price Changes Alert - Now using normalized z-score detection */}
                {provider.priceChanges.length > 0 && (
                  <div className="rounded-lg bg-amber-500/10 border border-amber-500/20 p-4">
                    <p className="font-semibold text-amber-500 flex items-center gap-2 mb-2">
                      <AlertTriangle className="h-4 w-4" />
                      Cambios Significativos de Precio ({">"}1.5 desviaciones estándar)
                    </p>
                    <div className="space-y-2">
                      {provider.priceChanges.map((change, idx) => (
                        <div key={idx} className="flex items-center justify-between text-sm">
                          <span className="text-muted-foreground">
                            {change.desde} → {change.hasta}
                          </span>
                          <span className={change.cambio > 0 ? "text-red-500" : "text-emerald-500"}>
                            {change.cambio > 0 ? "+" : ""}
                            {formatCurrency(change.cambio)} ({change.porcentaje > 0 ? "+" : ""}
                            {change.porcentaje.toFixed(1)}%)
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))
          )}
        </CardContent>
      </Card>

      {/* Outliers Section - unchanged */}
      {outliersData.length > 0 && (
        <Card className="bg-card border-amber-500/20">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <AlertTriangle className="h-5 w-5 text-amber-500" />
                  Valores Atípicos Detectados ({outliersData.length})
                </CardTitle>
                <CardDescription>Selecciona los valores para generar reporte o añade justificación</CardDescription>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={selectAllOutliers}>
                  {selectedOutliers.size === outliersData.length && outliersData.length > 0
                    ? "Deseleccionar Todo"
                    : "Seleccionar Todo"}
                </Button>
                <Button
                  size="sm"
                  onClick={generatePDFReport}
                  disabled={selectedOutliers.size === 0}
                  className="bg-amber-500 hover:bg-amber-600"
                >
                  <FileText className="mr-2 h-4 w-4" />
                  Generar PDF
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-12">
                    <Checkbox
                      checked={selectedOutliers.size === outliersData.length && outliersData.length > 0}
                      onCheckedChange={selectAllOutliers}
                    />
                  </TableHead>
                  <TableHead>Período</TableHead>
                  <TableHead>Servicio</TableHead>
                  <TableHead>Proveedor</TableHead>
                  <TableHead className="text-right">Valor</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead className="text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {outliersData.map((outlier) => {
                  const f = outlier.factura
                  const valor = variable === "consumo" ? getConsumoValue(f) : f.total_a_pagar

                  return (
                    <TableRow key={f.id} className={f.justificado ? "bg-emerald-500/5" : "bg-red-500/5"}>
                      <TableCell>
                        <Checkbox
                          checked={selectedOutliers.has(f.id)}
                          onCheckedChange={() => toggleOutlierSelection(f.id)}
                        />
                      </TableCell>
                      <TableCell className="font-medium">{f.periodo}</TableCell>
                      <TableCell>
                        <Badge
                          variant="secondary"
                          style={{
                            backgroundColor: `${SERVICE_COLORS[f.tipo_servicio].primary}20`,
                            color: SERVICE_COLORS[f.tipo_servicio].primary,
                          }}
                        >
                          {SERVICE_LABELS[f.tipo_servicio]}
                        </Badge>
                      </TableCell>
                      <TableCell>{f.proveedor}</TableCell>
                      <TableCell className="text-right font-mono">
                        {variable === "total" ? formatCurrency(valor) : formatNumber(valor)}
                      </TableCell>
                      <TableCell>
                        {f.justificado ? (
                          <Badge className="bg-emerald-500/10 text-emerald-500 border-emerald-500/20">
                            <CheckCircle className="mr-1 h-3 w-3" />
                            Justificado
                          </Badge>
                        ) : (
                          <Badge variant="destructive" className="bg-red-500/10 text-red-500 border-red-500/20">
                            <XCircle className="mr-1 h-3 w-3" />
                            Pendiente
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        {f.justificado ? (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setJustificationForm({
                                causa: f.justificacion?.causa || "",
                                descripcion: f.justificacion?.descripcion || "",
                              })
                              setJustificationDialog({ open: true, factura: f })
                            }}
                          >
                            Ver
                          </Button>
                        ) : (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setJustificationForm({ causa: "", descripcion: "" })
                              setJustificationDialog({ open: true, factura: f })
                            }}
                          >
                            Justificar
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {/* Justification Dialog */}
      <Dialog open={justificationDialog.open} onOpenChange={(open) => setJustificationDialog({ open, factura: null })}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {justificationDialog.factura?.justificado ? "Ver Justificación" : "Justificar Valor Atípico"}
            </DialogTitle>
            <DialogDescription>
              {justificationDialog.factura && (
                <>
                  Período: {justificationDialog.factura.periodo} | Servicio:{" "}
                  {SERVICE_LABELS[justificationDialog.factura.tipo_servicio]}
                </>
              )}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="causa">Causa del Atípico</Label>
              <Select
                value={justificationForm.causa}
                onValueChange={(v) => setJustificationForm((prev) => ({ ...prev, causa: v }))}
                disabled={justificationDialog.factura?.justificado}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Selecciona una causa" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="evento_especial">Evento Especial</SelectItem>
                  <SelectItem value="fuga_escape">Fuga o Escape</SelectItem>
                  <SelectItem value="aumento_produccion">Aumento de Producción</SelectItem>
                  <SelectItem value="error_lectura">Error de Lectura</SelectItem>
                  <SelectItem value="cambio_tarifa">Cambio de Tarifa</SelectItem>
                  <SelectItem value="temporada_alta">Temporada Alta</SelectItem>
                  <SelectItem value="equipo_dañado">Equipo Dañado</SelectItem>
                  <SelectItem value="otro">Otro</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="descripcion">Descripción Detallada</Label>
              <Textarea
                id="descripcion"
                value={justificationForm.descripcion}
                onChange={(e) => setJustificationForm((prev) => ({ ...prev, descripcion: e.target.value }))}
                placeholder="Describe la razón del valor atípico..."
                rows={4}
                disabled={justificationDialog.factura?.justificado}
              />
            </div>
            {justificationDialog.factura?.justificacion?.fecha_justificacion && (
              <p className="text-xs text-muted-foreground">
                Justificado el:{" "}
                {new Date(justificationDialog.factura.justificacion.fecha_justificacion).toLocaleDateString("es-CO")}
              </p>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setJustificationDialog({ open: false, factura: null })}>
              {justificationDialog.factura?.justificado ? "Cerrar" : "Cancelar"}
            </Button>
            {!justificationDialog.factura?.justificado && (
              <Button onClick={saveJustification} disabled={saving || !justificationForm.causa}>
                {saving ? "Guardando..." : "Guardar Justificación"}
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
