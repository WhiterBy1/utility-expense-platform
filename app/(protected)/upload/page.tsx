import { createClient } from "@/lib/supabase/server"
import { FileUploadZone } from "@/components/upload/file-upload-zone"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { SERVICE_LABELS, SERVICE_COLORS, type Factura, type TipoServicio } from "@/lib/types"
import { formatCurrency } from "@/lib/utils/statistics"
import { Zap, Droplets, Flame, Wifi, FileText, TrendingUp, TrendingDown, Minus } from "lucide-react"
import { cn } from "@/lib/utils"

const serviceIcons = {
  electricidad: Zap,
  agua_alcantarillado: Droplets,
  gas: Flame,
  telecomunicaciones: Wifi,
}

export default async function UploadPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return null

  // Fetch all facturas for the library
  const { data: facturas } = await supabase
    .from("facturas")
    .select("*")
    .eq("user_id", user.id)
    .order("periodo", { ascending: false })

  const typedFacturas = (facturas ?? []) as Factura[]

  // Group by service type
  const facturasByService = typedFacturas.reduce(
    (acc, f) => {
      if (!acc[f.tipo_servicio]) acc[f.tipo_servicio] = []
      acc[f.tipo_servicio].push(f)
      return acc
    },
    {} as Record<TipoServicio, Factura[]>,
  )

  // Calculate stats per service
  const serviceStats = (Object.keys(SERVICE_LABELS) as TipoServicio[]).map((service) => {
    const serviceFacturas = facturasByService[service] ?? []
    const total = serviceFacturas.reduce((sum, f) => sum + f.total_a_pagar, 0)
    const count = serviceFacturas.length
    const avg = count > 0 ? total / count : 0

    // Calculate trend
    const sorted = [...serviceFacturas].sort((a, b) => b.periodo.localeCompare(a.periodo))
    const recent = sorted[0]?.total_a_pagar ?? 0
    const previous = sorted[1]?.total_a_pagar ?? 0
    const trend = previous > 0 ? ((recent - previous) / previous) * 100 : 0

    return { service, total, count, avg, trend }
  })

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Cargar Documentos</h1>
        <p className="text-muted-foreground">
          Sube facturas en formato JSON, ZIP con múltiples JSONs, o PDFs/imágenes para OCR
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {serviceStats.map(({ service, total, count, trend }) => {
          const Icon = serviceIcons[service]
          const colors = SERVICE_COLORS[service]
          const TrendIcon = trend > 0 ? TrendingUp : trend < 0 ? TrendingDown : Minus

          return (
            <Card key={service} className="bg-card">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div className={cn("rounded-lg p-2", colors.bg)} style={{ color: colors.primary }}>
                    <Icon className="h-5 w-5" />
                  </div>
                  {count > 1 && (
                    <div
                      className={cn(
                        "flex items-center gap-1 text-xs",
                        trend > 0 ? "text-red-500" : trend < 0 ? "text-emerald-500" : "text-muted-foreground",
                      )}
                    >
                      <TrendIcon className="h-3 w-3" />
                      {Math.abs(trend).toFixed(1)}%
                    </div>
                  )}
                </div>
                <p className="mt-3 text-sm text-muted-foreground">{SERVICE_LABELS[service]}</p>
                <p className="text-xl font-bold">{formatCurrency(total)}</p>
                <p className="text-xs text-muted-foreground">{count} facturas</p>
              </CardContent>
            </Card>
          )
        })}
      </div>

      {/* Upload Zone */}
      <Card className="border-border bg-card">
        <CardHeader>
          <CardTitle>Subir Archivos</CardTitle>
          <CardDescription>
            Los archivos JSON se validan automáticamente. Los PDFs e imágenes serán procesados por OCR en el servidor.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <FileUploadZone userId={user.id} />
        </CardContent>
      </Card>

      {/* Document Library */}
      <Card className="border-border bg-card">
        <CardHeader>
          <CardTitle>Biblioteca de Documentos</CardTitle>
          <CardDescription>{typedFacturas.length} facturas almacenadas</CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="todos" className="w-full">
            <TabsList className="mb-4 flex-wrap h-auto gap-1 bg-secondary/50 p-1">
              <TabsTrigger
                value="todos"
                className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
              >
                <FileText className="mr-2 h-4 w-4" />
                Todos ({typedFacturas.length})
              </TabsTrigger>
              {(Object.keys(SERVICE_LABELS) as TipoServicio[]).map((service) => {
                const Icon = serviceIcons[service]
                const count = facturasByService[service]?.length ?? 0
                return (
                  <TabsTrigger
                    key={service}
                    value={service}
                    className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
                  >
                    <Icon className="mr-2 h-4 w-4" />
                    {SERVICE_LABELS[service]} ({count})
                  </TabsTrigger>
                )
              })}
            </TabsList>

            <TabsContent value="todos">
              <FacturaGrid facturas={typedFacturas} />
            </TabsContent>

            {(Object.keys(SERVICE_LABELS) as TipoServicio[]).map((service) => (
              <TabsContent key={service} value={service}>
                <FacturaGrid facturas={facturasByService[service] ?? []} />
              </TabsContent>
            ))}
          </Tabs>
        </CardContent>
      </Card>
    </div>
  )
}

function FacturaGrid({ facturas }: { facturas: Factura[] }) {
  if (facturas.length === 0) {
    return (
      <div className="py-12 text-center text-muted-foreground">
        <FileText className="mx-auto mb-3 h-12 w-12 opacity-50" />
        <p>No hay facturas en esta categoría</p>
      </div>
    )
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {facturas.map((factura) => {
        const Icon = serviceIcons[factura.tipo_servicio]
        const colors = SERVICE_COLORS[factura.tipo_servicio]
        const consumo = factura.consumo_kwh ?? factura.consumo_m3 ?? 0
        const unit = factura.tipo_servicio === "electricidad" ? "kWh" : "m³"

        return (
          <div
            key={factura.id}
            className="group rounded-xl border border-border bg-secondary/30 p-4 transition-all hover:bg-secondary/50 hover:border-primary/30"
          >
            <div className="mb-3 flex items-start justify-between">
              <div className={cn("rounded-lg p-2", colors.bg)} style={{ color: colors.primary }}>
                <Icon className="h-5 w-5" />
              </div>
              {factura.es_atipico && (
                <span className="rounded-full bg-amber-500/10 px-2 py-0.5 text-xs font-medium text-amber-500">
                  Atípico
                </span>
              )}
            </div>
            <p className="font-semibold">{SERVICE_LABELS[factura.tipo_servicio]}</p>
            <p className="text-sm text-muted-foreground">{factura.proveedor}</p>
            <div className="mt-3 flex items-center justify-between border-t border-border pt-3">
              <div>
                <p className="text-xs text-muted-foreground">Período</p>
                <p className="font-medium">{factura.periodo}</p>
              </div>
              <div className="text-right">
                <p className="text-xs text-muted-foreground">Total</p>
                <p className="font-semibold">{formatCurrency(factura.total_a_pagar)}</p>
              </div>
            </div>
            <div className="mt-2 text-xs text-muted-foreground">
              Consumo: {consumo.toFixed(2)} {unit}
            </div>
          </div>
        )
      })}
    </div>
  )
}
