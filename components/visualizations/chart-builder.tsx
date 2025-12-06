"use client"

import { useState, useMemo } from "react"
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ReferenceLine,
} from "recharts"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import { SERVICE_COLORS, SERVICE_LABELS, type Factura, type TipoServicio } from "@/lib/types"
import { calculateStatistics, formatCurrency, formatNumber, calculateTrend } from "@/lib/utils/statistics"

type ChartType = "area" | "line" | "bar" | "pie" | "scatter"
type Variable = "consumo" | "total" | "costo_unitario" | "subsidio"

interface ChartBuilderProps {
  facturas: Factura[]
}

const CHART_COLORS = ["#3B82F6", "#F59E0B", "#EF4444", "#8B5CF6", "#10B981", "#EC4899"]

export function ChartBuilder({ facturas }: ChartBuilderProps) {
  const [chartType, setChartType] = useState<ChartType>("area")
  const [service, setService] = useState<TipoServicio | "todos">("todos")
  const [variable, setVariable] = useState<Variable>("total")
  const [showTrend, setShowTrend] = useState(false)
  const [chartTitle, setChartTitle] = useState("Análisis de Consumos")

  // Filter facturas
  const filteredFacturas = service === "todos" ? facturas : facturas.filter((f) => f.tipo_servicio === service)

  const variableLabels: Record<Variable, string> = {
    consumo: "Consumo",
    total: "Total a Pagar (COP)",
    costo_unitario: "Costo Unitario (COP/kWh)",
    subsidio: "Subsidio (COP)",
  }

  // Prepare data based on variable - filter invalid values
  const getData = () => {
    const grouped = filteredFacturas.reduce(
      (acc, f) => {
        const key = f.periodo
        if (!acc[key]) {
          acc[key] = { periodo: key }
        }

        let value = 0
        switch (variable) {
          case "consumo":
            value = f.consumo_kwh ?? f.consumo_m3 ?? 0
            break
          case "total":
            value = f.total_a_pagar ?? 0
            break
          case "costo_unitario":
            value = f.costo_unitario_kwh ?? 0
            break
          case "subsidio":
            value = Math.abs(f.subsidio ?? 0)
            break
        }

        if (value > 0 && !isNaN(value)) {
          if (service === "todos") {
            acc[key][f.tipo_servicio] = (acc[key][f.tipo_servicio] || 0) + value
          } else {
            acc[key].value = (acc[key].value || 0) + value
          }
        }

        return acc
      },
      {} as Record<string, Record<string, number | string>>,
    )

    return Object.values(grouped).sort((a, b) => (a.periodo as string).localeCompare(b.periodo as string))
  }

  const data = getData()

  // Calculate statistics - filter invalid values
  const values = data
    .map((d) => {
      if (service === "todos") {
        return Object.entries(d)
          .filter(([k]) => k !== "periodo")
          .reduce((sum, [, v]) => sum + (typeof v === "number" && v > 0 ? v : 0), 0)
      }
      return typeof d.value === "number" && d.value > 0 ? d.value : 0
    })
    .filter((v) => v > 0)

  const stats = calculateStatistics(values)

  const trendData = useMemo(() => {
    if (!showTrend || data.length < 2) return null

    const trend = calculateTrend(values)
    const n = values.length
    const yMean = stats.media

    // Calculate linear regression line
    return data.map((d, i) => {
      const trendValue = yMean + trend.slope * (i - (n - 1) / 2)
      return {
        ...d,
        trendLine: Math.max(0, trendValue), // Ensure non-negative
      }
    })
  }, [data, values, showTrend, stats.media])

  // Pie chart data - filter invalid values
  const pieData =
    service === "todos"
      ? (Object.keys(SERVICE_LABELS) as TipoServicio[])
          .map((s) => ({
            name: SERVICE_LABELS[s],
            value: filteredFacturas
              .filter((f) => f.tipo_servicio === s)
              .reduce((sum, f) => {
                let val = 0
                switch (variable) {
                  case "consumo":
                    val = f.consumo_kwh ?? f.consumo_m3 ?? 0
                    break
                  case "total":
                    val = f.total_a_pagar ?? 0
                    break
                  default:
                    val = f.total_a_pagar ?? 0
                }
                return sum + (val > 0 ? val : 0)
              }, 0),
            color: SERVICE_COLORS[s].primary,
          }))
          .filter((d) => d.value > 0)
      : data
          .map((d, i) => ({
            name: d.periodo as string,
            value: typeof d.value === "number" && d.value > 0 ? d.value : 0,
            color: CHART_COLORS[i % CHART_COLORS.length],
          }))
          .filter((d) => d.value > 0)

  const chartData = showTrend && trendData ? trendData : data

  const renderChart = () => {
    switch (chartType) {
      case "area":
        return (
          <AreaChart data={chartData}>
            <defs>
              {service === "todos" ? (
                (Object.keys(SERVICE_LABELS) as TipoServicio[]).map((s) => (
                  <linearGradient key={s} id={`gradient-${s}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={SERVICE_COLORS[s].primary} stopOpacity={0.3} />
                    <stop offset="100%" stopColor={SERVICE_COLORS[s].primary} stopOpacity={0} />
                  </linearGradient>
                ))
              ) : (
                <linearGradient id="gradient-value" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#3B82F6" stopOpacity={0.3} />
                  <stop offset="100%" stopColor="#3B82F6" stopOpacity={0} />
                </linearGradient>
              )}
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
              tickFormatter={(v) =>
                variable === "total" || variable === "subsidio" ? `$${(v / 1000).toFixed(0)}k` : v.toFixed(0)
              }
              label={{
                value: variableLabels[variable],
                angle: -90,
                position: "insideLeft",
                fill: "#71717A",
                fontSize: 10,
              }}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: "#111118",
                border: "1px solid #27272A",
                borderRadius: "8px",
                color: "#ffff"
              }}
              formatter={(value: number) => [
                variable === "total" || variable === "subsidio" ? formatCurrency(value) : formatNumber(value),
                variableLabels[variable],
              ]}
            />
            <Legend />
            {service === "todos" ? (
              (Object.keys(SERVICE_LABELS) as TipoServicio[]).map((s) => (
                <Area
                  key={s}
                  type="monotone"
                  dataKey={s}
                  name={SERVICE_LABELS[s]}
                  stroke={SERVICE_COLORS[s].primary}
                  fill={`url(#gradient-${s})`}
                  strokeWidth={2}
                />
              ))
            ) : (
              <Area
                type="monotone"
                dataKey="value"
                name={SERVICE_LABELS[service]}
                stroke="#3B82F6"
                fill="url(#gradient-value)"
                strokeWidth={2}
              />
            )}
            {showTrend && (
              <Line
                type="linear"
                dataKey="trendLine"
                name="Tendencia"
                stroke="#F59E0B"
                strokeWidth={2}
                strokeDasharray="5 5"
                dot={false}
              />
            )}
          </AreaChart>
        )

      case "line":
        return (
          <LineChart data={chartData}>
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
              tickFormatter={(v) =>
                variable === "total" || variable === "subsidio" ? `$${(v / 1000).toFixed(0)}k` : v.toFixed(0)
              }
              label={{
                value: variableLabels[variable],
                angle: -90,
                position: "insideLeft",
                fill: "#71717A",
                fontSize: 10,
              }}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: "#111118",
                border: "1px solid #27272A",
                borderRadius: "8px",
                color: "#fafafa"
              }}
              formatter={(value: number) => [
                variable === "total" || variable === "subsidio" ? formatCurrency(value) : formatNumber(value),
                variableLabels[variable],
              ]}
            />
            <Legend />
            {service === "todos" ? (
              (Object.keys(SERVICE_LABELS) as TipoServicio[]).map((s) => (
                <Line
                  key={s}
                  type="monotone"
                  dataKey={s}
                  name={SERVICE_LABELS[s]}
                  stroke={SERVICE_COLORS[s].primary}
                  strokeWidth={2}
                  dot={{ fill: SERVICE_COLORS[s].primary, r: 4 }}
                />
              ))
            ) : (
              <Line
                type="monotone"
                dataKey="value"
                name={SERVICE_LABELS[service]}
                stroke="#3B82F6"
                strokeWidth={2}
                dot={{ fill: "#3B82F6", r: 4 }}
              />
            )}
            {showTrend && (
              <Line
                type="linear"
                dataKey="trendLine"
                name="Tendencia"
                stroke="#F59E0B"
                strokeWidth={2}
                strokeDasharray="5 5"
                dot={false}
              />
            )}
          </LineChart>
        )

      case "bar":
        return (
          <BarChart data={chartData}>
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
              tickFormatter={(v) =>
                variable === "total" || variable === "subsidio" ? `$${(v / 1000).toFixed(0)}k` : v.toFixed(0)
              }
              label={{
                value: variableLabels[variable],
                angle: -90,
                position: "insideLeft",
                fill: "#71717A",
                fontSize: 10,
              }}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: "#0000",
                border: "1px solid #27272A",
                borderRadius: "8px",
                color: "#fafafa"
              }}
              formatter={(value: number) => [
                variable === "total" || variable === "subsidio" ? formatCurrency(value) : formatNumber(value),
                variableLabels[variable],
              ]}
            />
            <Legend />
            {service === "todos" ? (
              (Object.keys(SERVICE_LABELS) as TipoServicio[]).map((s) => (
                <Bar
                  key={s}
                  dataKey={s}
                  name={SERVICE_LABELS[s]}
                  fill={SERVICE_COLORS[s].primary}
                  radius={[4, 4, 0, 0]}
                />
              ))
            ) : (
              <Bar dataKey="value" name={SERVICE_LABELS[service]} fill="#3B82F6" radius={[4, 4, 0, 0]} />
            )}
            {showTrend && (
              <ReferenceLine
                y={stats.media}
                stroke="#F59E0B"
                strokeDasharray="5 5"
                label={{
                  value: `Media: ${variable === "total" ? formatCurrency(stats.media) : formatNumber(stats.media)}`,
                  fill: "#F59E0B",
                  fontSize: 11,
                }}
              />
            )}
          </BarChart>
        )

      case "pie":
        return (
          <PieChart>
            <Pie
              data={pieData}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="50%"
              outerRadius={120}
              label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
              labelLine={{ stroke: "#71717A" }}
            >
              {pieData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip
              contentStyle={{
                backgroundColor: "#111118",
                border: "1px solid #27272A",
                borderRadius: "8px",
                color: "#ffff"
              }}
              itemStyle={{ color: '#FAFAFA' }}
              formatter={(value: number) => [
                variable === "total" || variable === "subsidio" ? formatCurrency(value) : formatNumber(value),
                variableLabels[variable],
              ]}
            />
            <Legend />
          </PieChart>
        )

      case "scatter":
        return (
          <ScatterChart>
            <CartesianGrid strokeDasharray="3 3" stroke="#27272A" />
            <XAxis
              type="number"
              dataKey="x"
              name="Consumo"
              stroke="#71717A"
              fontSize={12}
              tickLine={false}
              axisLine={false}
              domain={[0, "auto"]}
              label={{ value: "Consumo (kWh/m³)", position: "insideBottom", offset: -5, fill: "#71717A", fontSize: 11 }}
            />
            <YAxis
              type="number"
              dataKey="y"
              name="Total"
              stroke="#71717A"
              fontSize={12}
              tickLine={false}
              axisLine={false}
              domain={[0, "auto"]}
              tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`}
              label={{
                value: "Total a Pagar (COP)",
                angle: -90,
                position: "insideLeft",
                fill: "#71717A",
                fontSize: 10,
              }}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: "#111118",
                border: "1px solid #27272A",
                borderRadius: "8px",
                color: "#fafafa"
              }}
              itemStyle={{ color: '#FAFAFA' }}
              formatter={(value: number, name: string) => [
                name === "Consumo" ? formatNumber(value) : formatCurrency(value),
                name,
              ]}
              labelFormatter={(label) => `Período: ${label}`}
            />
            <Scatter
              data={filteredFacturas
                .map((f) => ({
                  x: f.consumo_kwh ?? f.consumo_m3 ?? 0,
                  y: f.total_a_pagar ?? 0,
                  name: f.periodo,
                }))
                .filter((d) => d.x > 0 && d.y > 0)}
              fill="#3B82F6"
              name="Facturas"
            />
          </ScatterChart>
        )
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-4">
      {/* Controls */}
      <Card className="lg:col-span-1">
        <CardHeader>
          <CardTitle className="text-lg">Configuración</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2">
            <Label>Título</Label>
            <Input
              value={chartTitle}
              onChange={(e) => setChartTitle(e.target.value)}
              className="bg-secondary border-0"
            />
          </div>

          <div className="space-y-2">
            <Label>Tipo de Gráfica</Label>
            <Select value={chartType} onValueChange={(v) => setChartType(v as ChartType)}>
              <SelectTrigger className="bg-secondary border-0">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="area">Área</SelectItem>
                <SelectItem value="line">Líneas</SelectItem>
                <SelectItem value="bar">Barras</SelectItem>
                <SelectItem value="pie">Pastel</SelectItem>
                <SelectItem value="scatter">Dispersión</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Servicio</Label>
            <Select value={service} onValueChange={(v) => setService(v as TipoServicio | "todos")}>
              <SelectTrigger className="bg-secondary border-0">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todos los Servicios</SelectItem>
                {(Object.keys(SERVICE_LABELS) as TipoServicio[]).map((s) => (
                  <SelectItem key={s} value={s}>
                    {SERVICE_LABELS[s]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Variable</Label>
            <Select value={variable} onValueChange={(v) => setVariable(v as Variable)}>
              <SelectTrigger className="bg-secondary border-0">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="consumo">Consumo</SelectItem>
                <SelectItem value="total">Total a Pagar</SelectItem>
                <SelectItem value="subsidio">Subsidio</SelectItem>
                {service === "electricidad" && <SelectItem value="costo_unitario">Costo Unitario</SelectItem>}
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center justify-between">
            <Label>Mostrar Tendencia</Label>
            <Switch checked={showTrend} onCheckedChange={setShowTrend} />
          </div>

          {showTrend && (
            <p className="text-xs text-muted-foreground">
              {chartType === "bar"
                ? "Muestra línea de referencia con la media"
                : "Muestra línea de tendencia lineal (regresión)"}
            </p>
          )}
        </CardContent>
      </Card>

      {/* Chart */}
      <Card className="lg:col-span-3">
        <CardHeader>
          <CardTitle>{chartTitle}</CardTitle>
          <CardDescription>
            {variableLabels[variable]} por período
            {service !== "todos" && ` - ${SERVICE_LABELS[service]}`}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-[400px]">
            <ResponsiveContainer width="100%" height="100%">
              {renderChart()}
            </ResponsiveContainer>
          </div>

          {/* Statistics */}
          <div className="mt-6 grid grid-cols-4 gap-4 rounded-lg bg-secondary/50 p-4">
            <div>
              <p className="text-xs text-muted-foreground">Media</p>
              <p className="text-lg font-semibold">
                {variable === "total" || variable === "subsidio"
                  ? formatCurrency(stats.media)
                  : formatNumber(stats.media)}
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Desv. Estándar</p>
              <p className="text-lg font-semibold">{formatNumber(stats.desviacionEstandar)}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Mínimo</p>
              <p className="text-lg font-semibold">
                {variable === "total" || variable === "subsidio"
                  ? formatCurrency(stats.minimo)
                  : formatNumber(stats.minimo)}
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Máximo</p>
              <p className="text-lg font-semibold">
                {variable === "total" || variable === "subsidio"
                  ? formatCurrency(stats.maximo)
                  : formatNumber(stats.maximo)}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
