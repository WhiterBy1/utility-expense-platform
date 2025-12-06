"use client"

import { useState, useEffect } from "react"
import { createClient } from "@/lib/supabase/client"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Loader2, Save } from "lucide-react"
import type { UserSettings } from "@/lib/types"

export default function SettingsPage() {
  const [settings, setSettings] = useState<Partial<UserSettings>>({
    empresa_nombre: "",
    direccion: "",
    metodo_deteccion_atipicos: "iqr",
    umbral_alertas: 20,
    horizonte_prediccion: 3,
    notificaciones: {
      atipicos: true,
      vencimientos: true,
      predicciones: true,
    },
  })
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null)

  useEffect(() => {
    const loadSettings = async () => {
      const supabase = createClient()
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (user) {
        const { data } = await supabase.from("user_settings").select("*").eq("user_id", user.id).single()

        if (data) {
          setSettings(data)
        }
      }
      setIsLoading(false)
    }

    loadSettings()
  }, [])

  const handleSave = async () => {
    setIsSaving(true)
    setMessage(null)

    try {
      const supabase = createClient()
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (!user) throw new Error("No autenticado")

      const { error } = await supabase.from("user_settings").upsert({
        user_id: user.id,
        ...settings,
        updated_at: new Date().toISOString(),
      })

      if (error) throw error

      setMessage({ type: "success", text: "Configuración guardada correctamente" })
    } catch (error) {
      setMessage({
        type: "error",
        text: error instanceof Error ? error.message : "Error al guardar",
      })
    } finally {
      setIsSaving(false)
    }
  }

  if (isLoading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Configuración</h1>
        <p className="text-muted-foreground">Personaliza tu experiencia en FluxControl</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Company Info */}
        <Card className="bg-card">
          <CardHeader>
            <CardTitle>Información de la Empresa</CardTitle>
            <CardDescription>Datos básicos de tu organización</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="empresa">Nombre de la Empresa</Label>
              <Input
                id="empresa"
                value={settings.empresa_nombre ?? ""}
                onChange={(e) => setSettings((prev) => ({ ...prev, empresa_nombre: e.target.value }))}
                className="bg-secondary border-0"
                placeholder="Mi Empresa S.A.S."
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="direccion">Dirección</Label>
              <Input
                id="direccion"
                value={settings.direccion ?? ""}
                onChange={(e) => setSettings((prev) => ({ ...prev, direccion: e.target.value }))}
                className="bg-secondary border-0"
                placeholder="Calle 123 #45-67"
              />
            </div>
          </CardContent>
        </Card>

        {/* Analysis Preferences */}
        <Card className="bg-card">
          <CardHeader>
            <CardTitle>Preferencias de Análisis</CardTitle>
            <CardDescription>Configura cómo se analizan tus datos</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Método de Detección de Atípicos</Label>
              <Select
                value={settings.metodo_deteccion_atipicos}
                onValueChange={(v) => setSettings((prev) => ({ ...prev, metodo_deteccion_atipicos: v }))}
              >
                <SelectTrigger className="bg-secondary border-0">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="iqr">IQR (Rango Intercuartílico)</SelectItem>
                  <SelectItem value="zscore">Z-Score</SelectItem>
                  <SelectItem value="percentiles">Percentiles</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="umbral">Umbral de Alertas (%)</Label>
              <Input
                id="umbral"
                type="number"
                value={settings.umbral_alertas ?? 20}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    umbral_alertas: Number(e.target.value),
                  }))
                }
                className="bg-secondary border-0"
              />
            </div>
            <div className="space-y-2">
              <Label>Horizonte de Predicción</Label>
              <Select
                value={String(settings.horizonte_prediccion ?? 3)}
                onValueChange={(v) => setSettings((prev) => ({ ...prev, horizonte_prediccion: Number(v) }))}
              >
                <SelectTrigger className="bg-secondary border-0">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="1">1 mes</SelectItem>
                  <SelectItem value="3">3 meses</SelectItem>
                  <SelectItem value="6">6 meses</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Notifications */}
        <Card className="bg-card lg:col-span-2">
          <CardHeader>
            <CardTitle>Notificaciones</CardTitle>
            <CardDescription>Configura qué alertas deseas recibir</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="flex items-center justify-between rounded-lg bg-secondary/50 p-4">
                <div>
                  <p className="font-medium">Atípicos Detectados</p>
                  <p className="text-sm text-muted-foreground">Alertas cuando se detectan consumos anormales</p>
                </div>
                <Switch
                  checked={settings.notificaciones?.atipicos ?? true}
                  onCheckedChange={(checked) =>
                    setSettings((prev) => ({
                      ...prev,
                      notificaciones: { ...prev.notificaciones!, atipicos: checked },
                    }))
                  }
                />
              </div>
              <div className="flex items-center justify-between rounded-lg bg-secondary/50 p-4">
                <div>
                  <p className="font-medium">Vencimientos</p>
                  <p className="text-sm text-muted-foreground">Recordatorios de facturas próximas a vencer</p>
                </div>
                <Switch
                  checked={settings.notificaciones?.vencimientos ?? true}
                  onCheckedChange={(checked) =>
                    setSettings((prev) => ({
                      ...prev,
                      notificaciones: { ...prev.notificaciones!, vencimientos: checked },
                    }))
                  }
                />
              </div>
              <div className="flex items-center justify-between rounded-lg bg-secondary/50 p-4">
                <div>
                  <p className="font-medium">Predicciones</p>
                  <p className="text-sm text-muted-foreground">Alertas sobre predicciones de consumo</p>
                </div>
                <Switch
                  checked={settings.notificaciones?.predicciones ?? true}
                  onCheckedChange={(checked) =>
                    setSettings((prev) => ({
                      ...prev,
                      notificaciones: { ...prev.notificaciones!, predicciones: checked },
                    }))
                  }
                />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Save Button */}
      <div className="flex items-center gap-4">
        <Button onClick={handleSave} disabled={isSaving}>
          {isSaving ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Guardando...
            </>
          ) : (
            <>
              <Save className="mr-2 h-4 w-4" />
              Guardar Cambios
            </>
          )}
        </Button>
        {message && (
          <p className={cn("text-sm", message.type === "success" ? "text-emerald-500" : "text-red-500")}>
            {message.text}
          </p>
        )}
      </div>
    </div>
  )
}

function cn(...classes: (string | boolean | undefined)[]) {
  return classes.filter(Boolean).join(" ")
}
