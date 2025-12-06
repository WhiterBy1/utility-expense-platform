"use client"

import { useCallback, useState } from "react"
import { useDropzone } from "react-dropzone"
import { Upload, File, X, CheckCircle, AlertCircle, Loader2, FolderArchive, FileJson } from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { createClient } from "@/lib/supabase/client"
import { validateFacturaJSON, parseFacturaForDB } from "@/lib/utils/validation"
import type { FacturaJSON } from "@/lib/types"
import JSZip from "jszip"

interface UploadedFile {
  id: string
  file: File | Blob
  name: string
  status: "pending" | "processing" | "success" | "error"
  progress: number
  error?: string
  data?: FacturaJSON
  source: "json" | "zip" | "pdf" | "image"
}

export function FileUploadZone({ userId }: { userId: string }) {
  const [files, setFiles] = useState<UploadedFile[]>([])
  const [isProcessing, setIsProcessing] = useState(false)

  const processJSONFile = async (file: File): Promise<{ data?: FacturaJSON; error?: string }> => {
    try {
      const text = await file.text()
      const json = JSON.parse(text)
      const validation = validateFacturaJSON(json)

      if (!validation.valid) {
        return { error: validation.errors.join(", ") }
      }

      return { data: validation.data }
    } catch {
      return { error: "Error al parsear el archivo JSON" }
    }
  }

  const processZIPFile = async (file: File): Promise<UploadedFile[]> => {
    const zip = new JSZip()
    const contents = await zip.loadAsync(file)
    const jsonFiles: UploadedFile[] = []

    for (const [filename, zipEntry] of Object.entries(contents.files)) {
      if (!zipEntry.dir && filename.endsWith(".json")) {
        const content = await zipEntry.async("string")
        try {
          const json = JSON.parse(content)
          const validation = validateFacturaJSON(json)

          const blob = new Blob([content], { type: "application/json" })

          jsonFiles.push({
            id: `${Date.now()}-${filename}`,
            file: blob,
            name: filename,
            status: validation.valid ? "pending" : "error",
            progress: 0,
            error: validation.valid ? undefined : validation.errors.join(", "),
            data: validation.data,
            source: "zip",
          })
        } catch {
          const blob = new Blob([content], { type: "application/json" })
          jsonFiles.push({
            id: `${Date.now()}-${filename}`,
            file: blob,
            name: filename,
            status: "error",
            progress: 0,
            error: "Error al parsear JSON",
            source: "zip",
          })
        }
      }
    }

    return jsonFiles
  }

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    const newFiles: UploadedFile[] = []

    for (const file of acceptedFiles) {
      if (file.name.endsWith(".zip")) {
        const zipFiles = await processZIPFile(file)
        newFiles.push(...zipFiles)
      } else if (file.name.endsWith(".json")) {
        const result = await processJSONFile(file)
        newFiles.push({
          id: `${Date.now()}-${file.name}`,
          file,
          name: file.name,
          status: result.error ? "error" : "pending",
          progress: 0,
          error: result.error,
          data: result.data,
          source: "json",
        })
      } else {
        // PDF or image - mark as pending for OCR (handled by external server)
        newFiles.push({
          id: `${Date.now()}-${file.name}`,
          file,
          name: file.name,
          status: "pending",
          progress: 0,
          source: file.type.includes("pdf") ? "pdf" : "image",
        })
      }
    }

    setFiles((prev) => [...prev, ...newFiles])
  }, [])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      "application/json": [".json"],
      "application/zip": [".zip"],
      "application/pdf": [".pdf"],
      "image/*": [".png", ".jpg", ".jpeg", ".webp"],
    },
  })

  const removeFile = (id: string) => {
    setFiles((prev) => prev.filter((f) => f.id !== id))
  }

  const uploadFiles = async () => {
    setIsProcessing(true)
    const supabase = createClient()

    for (const uploadedFile of files) {
      if (uploadedFile.status !== "pending" || !uploadedFile.data) continue

      setFiles((prev) => prev.map((f) => (f.id === uploadedFile.id ? { ...f, status: "processing", progress: 50 } : f)))

      try {
        const dbData = parseFacturaForDB(uploadedFile.data, userId)

        const { error } = await supabase.from("facturas").upsert(dbData, {
          onConflict: "user_id,factura_id",
        })

        if (error) throw error

        setFiles((prev) => prev.map((f) => (f.id === uploadedFile.id ? { ...f, status: "success", progress: 100 } : f)))
      } catch (error) {
        setFiles((prev) =>
          prev.map((f) =>
            f.id === uploadedFile.id
              ? { ...f, status: "error", error: error instanceof Error ? error.message : "Error desconocido" }
              : f,
          ),
        )
      }
    }

    setIsProcessing(false)
  }

  const clearCompleted = () => {
    setFiles((prev) => prev.filter((f) => f.status !== "success"))
  }

  const pendingCount = files.filter((f) => f.status === "pending" && f.data).length
  const successCount = files.filter((f) => f.status === "success").length
  const errorCount = files.filter((f) => f.status === "error").length
  const ocrPendingCount = files.filter(
    (f) => f.status === "pending" && !f.data && (f.source === "pdf" || f.source === "image"),
  ).length

  return (
    <div className="space-y-6">
      {/* Drop zone */}
      <div
        {...getRootProps()}
        className={cn(
          "relative cursor-pointer rounded-xl border-2 border-dashed p-12 text-center transition-all duration-200",
          isDragActive
            ? "border-primary bg-primary/5 scale-[1.02]"
            : "border-border hover:border-primary/50 hover:bg-secondary/50",
        )}
      >
        <input {...getInputProps()} />
        <div className="flex flex-col items-center gap-4">
          <div className="rounded-full bg-primary/10 p-4">
            <Upload className="h-8 w-8 text-primary" />
          </div>
          <div>
            <p className="text-lg font-medium">
              {isDragActive ? "Suelta los archivos aquí" : "Arrastra archivos o haz clic para seleccionar"}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">JSON, ZIP (con JSONs), PDF o imágenes (PNG, JPG, WEBP)</p>
          </div>
          {/* Supported formats */}
          <div className="mt-4 flex flex-wrap justify-center gap-3">
            <div className="flex items-center gap-2 rounded-lg bg-secondary/70 px-3 py-1.5 text-xs">
              <FileJson className="h-4 w-4 text-emerald-500" />
              <span>JSON</span>
            </div>
            <div className="flex items-center gap-2 rounded-lg bg-secondary/70 px-3 py-1.5 text-xs">
              <FolderArchive className="h-4 w-4 text-amber-500" />
              <span>ZIP</span>
            </div>
            <div className="flex items-center gap-2 rounded-lg bg-secondary/70 px-3 py-1.5 text-xs">
              <File className="h-4 w-4 text-red-500" />
              <span>PDF (OCR)</span>
            </div>
            <div className="flex items-center gap-2 rounded-lg bg-secondary/70 px-3 py-1.5 text-xs">
              <File className="h-4 w-4 text-blue-500" />
              <span>Imágenes (OCR)</span>
            </div>
          </div>
        </div>
      </div>

      {/* File list */}
      {files.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold">Archivos ({files.length})</h3>
            <div className="flex items-center gap-4 text-sm">
              <span className="text-emerald-500">{successCount} completados</span>
              <span className="text-amber-500">{pendingCount} pendientes</span>
              {ocrPendingCount > 0 && <span className="text-blue-500">{ocrPendingCount} para OCR</span>}
              <span className="text-red-500">{errorCount} errores</span>
            </div>
          </div>

          <div className="max-h-[400px] space-y-2 overflow-y-auto rounded-lg border border-border p-4 scrollbar-thin">
            {files.map((file) => (
              <div key={file.id} className="flex items-center gap-4 rounded-lg bg-secondary/50 p-3">
                <div
                  className={cn(
                    "rounded-lg p-2",
                    file.status === "success" && "bg-emerald-500/10 text-emerald-500",
                    file.status === "error" && "bg-red-500/10 text-red-500",
                    file.status === "pending" && "bg-primary/10 text-primary",
                    file.status === "processing" && "bg-amber-500/10 text-amber-500",
                  )}
                >
                  {file.status === "success" ? (
                    <CheckCircle className="h-5 w-5" />
                  ) : file.status === "error" ? (
                    <AlertCircle className="h-5 w-5" />
                  ) : file.status === "processing" ? (
                    <Loader2 className="h-5 w-5 animate-spin" />
                  ) : file.source === "zip" ? (
                    <FolderArchive className="h-5 w-5" />
                  ) : file.source === "json" ? (
                    <FileJson className="h-5 w-5" />
                  ) : (
                    <File className="h-5 w-5" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="truncate font-medium">{file.name}</p>
                    <span
                      className={cn(
                        "rounded px-1.5 py-0.5 text-xs font-medium",
                        file.source === "json" && "bg-emerald-500/10 text-emerald-500",
                        file.source === "zip" && "bg-amber-500/10 text-amber-500",
                        file.source === "pdf" && "bg-red-500/10 text-red-500",
                        file.source === "image" && "bg-blue-500/10 text-blue-500",
                      )}
                    >
                      {file.source.toUpperCase()}
                    </span>
                  </div>
                  {file.error && <p className="text-sm text-red-500">{file.error}</p>}
                  {file.data && file.status === "pending" && (
                    <p className="text-sm text-muted-foreground">
                      {file.data.tipo_servicio} - {file.data.periodo} - ${file.data.total_a_pagar.toLocaleString()}
                    </p>
                  )}
                  {!file.data && file.status === "pending" && (file.source === "pdf" || file.source === "image") && (
                    <p className="text-sm text-blue-500">Pendiente de OCR (procesamiento externo)</p>
                  )}
                  {file.status === "processing" && <Progress value={file.progress} className="mt-2 h-1" />}
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => removeFile(file.id)}
                  disabled={file.status === "processing"}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>

          <div className="flex gap-3">
            <Button onClick={uploadFiles} disabled={pendingCount === 0 || isProcessing} className="flex-1">
              {isProcessing ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Procesando...
                </>
              ) : (
                `Guardar ${pendingCount} archivo${pendingCount !== 1 ? "s" : ""}`
              )}
            </Button>
            {successCount > 0 && (
              <Button variant="outline" onClick={clearCompleted}>
                Limpiar completados
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
