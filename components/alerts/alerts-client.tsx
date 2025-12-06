"use client"

import { useState } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { AlertTriangle, Bell, Clock, TrendingUp, CheckCircle, X, Eye, FileText } from "lucide-react"
import { cn } from "@/lib/utils"
import { SERVICE_LABELS, SERVICE_COLORS, type Alerta, type Factura } from "@/lib/types"
import { createClient } from "@/lib/supabase/client"
import { formatCurrency } from "@/lib/utils/statistics"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

const alertIcons = {
  atipico: AlertTriangle,
  vencimiento: Clock,
  prediccion: TrendingUp,
  tendencia: Bell,
}

const alertColors = {
  info: "text-blue-500 bg-blue-500/10 border-blue-500/20",
  warning: "text-amber-500 bg-amber-500/10 border-amber-500/20",
  critical: "text-red-500 bg-red-500/10 border-red-500/20",
}

interface AlertsClientProps {
  unreadAlerts: Alerta[]
  readAlerts: Alerta[]
  resolvedAlerts: Alerta[]
  unreportedOutliers: Factura[]
}

export function AlertsClient({
  unreadAlerts: initialUnread,
  readAlerts: initialRead,
  resolvedAlerts: initialResolved,
  unreportedOutliers: initialOutliers,
}: AlertsClientProps) {
  const [unreadAlerts, setUnreadAlerts] = useState(initialUnread)
  const [readAlerts, setReadAlerts] = useState(initialRead)
  const [resolvedAlerts, setResolvedAlerts] = useState(initialResolved)
  const [unreportedOutliers, setUnreportedOutliers] = useState(initialOutliers)
  const [justificationDialog, setJustificationDialog] = useState<{
    open: boolean
    factura: Factura | null
  }>({ open: false, factura: null })
  const [justificationForm, setJustificationForm] = useState({
    causa: "",
    descripcion: "",
  })
  const [saving, setSaving] = useState(false)

  const markAsRead = async (alert: Alerta) => {
    const supabase = createClient()
    await supabase.from("alertas").update({ leida: true }).eq("id", alert.id)

    setUnreadAlerts((prev) => prev.filter((a) => a.id !== alert.id))
    setReadAlerts((prev) => [{ ...alert, leida: true }, ...prev])
  }

  const markAsResolved = async (alert: Alerta) => {
    const supabase = createClient()
    await supabase.from("alertas").update({ resuelta: true }).eq("id", alert.id)

    setReadAlerts((prev) => prev.filter((a) => a.id !== alert.id))
    setUnreadAlerts((prev) => prev.filter((a) => a.id !== alert.id))
    setResolvedAlerts((prev) => [{ ...alert, resuelta: true }, ...prev])
  }

  const ignoreOutlier = async (factura: Factura) => {
    const supabase = createClient()

    // Mark as not outlier (ignore it)
    await supabase.from("facturas").update({ es_atipico: false }).eq("id", factura.id)

    setUnreportedOutliers((prev) => prev.filter((f) => f.id !== factura.id))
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

      await supabase
        .from("facturas")
        .update({
          justificado: true,
          justificacion,
        })
        .eq("id", justificationDialog.factura.id)

      setUnreportedOutliers((prev) => prev.filter((f) => f.id !== justificationDialog.factura!.id))
      setJustificationDialog({ open: false, factura: null })
      setJustificationForm({ causa: "", descripcion: "" })
    } catch (error) {
      console.error("Error saving justification:", error)
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <Tabs defaultValue="outliers" className="w-full">
        <TabsList>
          <TabsTrigger value="outliers">Atípicos sin Reportar ({unreportedOutliers.length})</TabsTrigger>
          <TabsTrigger value="unread">Sin Leer ({unreadAlerts.length})</TabsTrigger>
          <TabsTrigger value="pending">Pendientes ({readAlerts.length})</TabsTrigger>
          <TabsTrigger value="resolved">Resueltas ({resolvedAlerts.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="outliers" className="mt-6">
          <OutliersList
            outliers={unreportedOutliers}
            onJustify={(f) => {
              setJustificationForm({ causa: "", descripcion: "" })
              setJustificationDialog({ open: true, factura: f })
            }}
            onIgnore={ignoreOutlier}
          />
        </TabsContent>

        <TabsContent value="unread" className="mt-6">
          <AlertList alerts={unreadAlerts} onMarkRead={markAsRead} onResolve={markAsResolved} />
        </TabsContent>

        <TabsContent value="pending" className="mt-6">
          <AlertList alerts={readAlerts} onResolve={markAsResolved} />
        </TabsContent>

        <TabsContent value="resolved" className="mt-6">
          <AlertList alerts={resolvedAlerts} />
        </TabsContent>
      </Tabs>

      {/* Justification Dialog */}
      <Dialog open={justificationDialog.open} onOpenChange={(open) => setJustificationDialog({ open, factura: null })}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Justificar Valor Atípico</DialogTitle>
            <DialogDescription>
              {justificationDialog.factura && (
                <>
                  Período: {justificationDialog.factura.periodo} | Servicio:{" "}
                  {SERVICE_LABELS[justificationDialog.factura.tipo_servicio]} | Total:{" "}
                  {formatCurrency(justificationDialog.factura.total_a_pagar)}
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
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setJustificationDialog({ open: false, factura: null })}>
              Cancelar
            </Button>
            <Button onClick={saveJustification} disabled={saving || !justificationForm.causa}>
              {saving ? "Guardando..." : "Guardar Justificación"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}

function OutliersList({
  outliers,
  onJustify,
  onIgnore,
}: {
  outliers: Factura[]
  onJustify: (f: Factura) => void
  onIgnore: (f: Factura) => void
}) {
  if (outliers.length === 0) {
    return (
      <div className="py-12 text-center text-muted-foreground">
        <CheckCircle className="mx-auto mb-3 h-12 w-12 opacity-50 text-emerald-500" />
        <p>No hay valores atípicos sin reportar</p>
        <p className="text-sm mt-1">Todos los atípicos han sido justificados o ignorados</p>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {outliers.map((factura) => (
        <Card key={factura.id} className="bg-card border-amber-500/20">
          <CardContent className="flex items-start gap-4 p-4">
            <div className="rounded-lg p-2 bg-amber-500/10 text-amber-500">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div className="flex-1">
              <div className="flex items-start justify-between">
                <div>
                  <p className="font-semibold">Valor Atípico Detectado</p>
                  <p className="text-sm text-muted-foreground mt-1">
                    {SERVICE_LABELS[factura.tipo_servicio]} - {factura.proveedor} - Período: {factura.periodo}
                  </p>
                  <p className="text-lg font-bold mt-2">{formatCurrency(factura.total_a_pagar)}</p>
                </div>
                <Badge
                  variant="secondary"
                  style={{
                    backgroundColor: `${SERVICE_COLORS[factura.tipo_servicio].primary}20`,
                    color: SERVICE_COLORS[factura.tipo_servicio].primary,
                  }}
                >
                  {SERVICE_LABELS[factura.tipo_servicio]}
                </Badge>
              </div>
              <div className="flex gap-2 mt-4">
                <Button size="sm" onClick={() => onJustify(factura)}>
                  <FileText className="mr-2 h-4 w-4" />
                  Justificar
                </Button>
                <Button size="sm" variant="outline" onClick={() => onIgnore(factura)}>
                  <X className="mr-2 h-4 w-4" />
                  Ignorar
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}

function AlertList({
  alerts,
  onMarkRead,
  onResolve,
}: {
  alerts: Alerta[]
  onMarkRead?: (alert: Alerta) => void
  onResolve?: (alert: Alerta) => void
}) {
  if (alerts.length === 0) {
    return (
      <div className="py-12 text-center text-muted-foreground">
        <Bell className="mx-auto mb-3 h-12 w-12 opacity-50" />
        <p>No hay alertas en esta categoría</p>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {alerts.map((alert) => {
        const Icon = alertIcons[alert.tipo]
        const colorClass = alertColors[alert.severidad]

        return (
          <Card key={alert.id} className={cn("bg-card border", colorClass.split(" ")[2])}>
            <CardContent className="flex items-start gap-4 p-4">
              <div className={cn("rounded-lg p-2", colorClass)}>
                <Icon className="h-5 w-5" />
              </div>
              <div className="flex-1">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="font-semibold">{alert.titulo}</p>
                    {alert.descripcion && <p className="mt-1 text-sm text-muted-foreground">{alert.descripcion}</p>}
                  </div>
                  <span
                    className={cn(
                      "rounded-full px-2 py-0.5 text-xs font-medium",
                      alert.severidad === "critical" && "bg-red-500/10 text-red-500",
                      alert.severidad === "warning" && "bg-amber-500/10 text-amber-500",
                      alert.severidad === "info" && "bg-blue-500/10 text-blue-500",
                    )}
                  >
                    {alert.severidad === "critical"
                      ? "Crítico"
                      : alert.severidad === "warning"
                        ? "Advertencia"
                        : "Info"}
                  </span>
                </div>
                <div className="flex items-center justify-between mt-4">
                  <p className="text-xs text-muted-foreground">
                    {new Date(alert.created_at).toLocaleDateString("es-CO", {
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </p>
                  <div className="flex gap-2">
                    {onMarkRead && !alert.leida && (
                      <Button size="sm" variant="ghost" onClick={() => onMarkRead(alert)}>
                        <Eye className="mr-2 h-4 w-4" />
                        Marcar leída
                      </Button>
                    )}
                    {onResolve && !alert.resuelta && (
                      <Button size="sm" variant="outline" onClick={() => onResolve(alert)}>
                        <CheckCircle className="mr-2 h-4 w-4" />
                        Resolver
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}
