"use client"

import { useState } from "react"
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"
import { SERVICE_COLORS, SERVICE_LABELS, type TipoServicio } from "@/lib/types"
import { Button } from "@/components/ui/button"
import { AreaChartIcon, BarChart3 } from "lucide-react"

interface ConsumptionChartProps {
  data: Array<{
    periodo: string
    electricidad?: number
    agua_alcantarillado?: number
    gas?: number
    telecomunicaciones?: number
  }>
}

export function ConsumptionChart({ data }: ConsumptionChartProps) {
  const [chartType, setChartType] = useState<"area" | "bar">("area")
  const services = Object.keys(SERVICE_COLORS) as TipoServicio[]

  return (
    <div className="rounded-xl border border-border bg-card p-6">
      <div className="mb-6 flex items-center justify-between">
        <h3 className="text-lg font-semibold">Consumo por Servicio</h3>
        <div className="flex gap-1 rounded-lg bg-secondary/50 p-1">
          <Button
            variant="ghost"
            size="sm"
            className={chartType === "area" ? "bg-primary text-primary-foreground" : ""}
            onClick={() => setChartType("area")}
          >
            <AreaChartIcon className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className={chartType === "bar" ? "bg-primary text-primary-foreground" : ""}
            onClick={() => setChartType("bar")}
          >
            <BarChart3 className="h-4 w-4" />
          </Button>
        </div>
      </div>
      <div className="h-[350px]">
        <ResponsiveContainer width="100%" height="100%">
          {chartType === "area" ? (
            <AreaChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
              <defs>
                {services.map((service) => (
                  <linearGradient key={service} id={`gradient-${service}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={SERVICE_COLORS[service].primary} stopOpacity={0.3} />
                    <stop offset="100%" stopColor={SERVICE_COLORS[service].primary} stopOpacity={0} />
                  </linearGradient>
                ))}
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#27272A" vertical={false} />
              <XAxis dataKey="periodo" stroke="#71717A" fontSize={12} tickLine={false} axisLine={false} />
              <YAxis
                stroke="#71717A"
                fontSize={12}
                tickLine={false}
                axisLine={false}
                tickFormatter={(value) => `$${(value / 1000).toFixed(0)}k`}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#111118",
                  border: "1px solid #27272A",
                  borderRadius: "8px",
                  fontSize: "12px",
                }}
                formatter={(value: number) =>
                  new Intl.NumberFormat("es-CO", {
                    style: "currency",
                    currency: "COP",
                    minimumFractionDigits: 0,
                  }).format(value)
                }
              />
              <Legend
                verticalAlign="top"
                height={36}
                formatter={(value) => SERVICE_LABELS[value as TipoServicio] || value}
              />
              {services.map((service) => (
                <Area
                  key={service}
                  type="monotone"
                  dataKey={service}
                  name={service}
                  stroke={SERVICE_COLORS[service].primary}
                  fill={`url(#gradient-${service})`}
                  strokeWidth={2}
                />
              ))}
            </AreaChart>
          ) : (
            <BarChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#27272A" vertical={false} />
              <XAxis dataKey="periodo" stroke="#71717A" fontSize={12} tickLine={false} axisLine={false} />
              <YAxis
                stroke="#71717A"
                fontSize={12}
                tickLine={false}
                axisLine={false}
                tickFormatter={(value) => `$${(value / 1000).toFixed(0)}k`}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#111118",
                  border: "1px solid #27272A",
                  borderRadius: "8px",
                  fontSize: "12px",
                }}
                formatter={(value: number) =>
                  new Intl.NumberFormat("es-CO", {
                    style: "currency",
                    currency: "COP",
                    minimumFractionDigits: 0,
                  }).format(value)
                }
              />
              <Legend
                verticalAlign="top"
                height={36}
                formatter={(value) => SERVICE_LABELS[value as TipoServicio] || value}
              />
              {services.map((service) => (
                <Bar
                  key={service}
                  dataKey={service}
                  name={service}
                  fill={SERVICE_COLORS[service].primary}
                  radius={[4, 4, 0, 0]}
                />
              ))}
            </BarChart>
          )}
        </ResponsiveContainer>
      </div>
    </div>
  )
}
