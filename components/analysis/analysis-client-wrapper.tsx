"use client"

import { useRouter } from "next/navigation"
import { StatisticsPanel } from "./statistics-panel"
import type { Factura } from "@/lib/types"

interface AnalysisClientWrapperProps {
  facturas: Factura[]
}

export function AnalysisClientWrapper({ facturas }: AnalysisClientWrapperProps) {
  const router = useRouter()

  const handleFacturaUpdate = () => {
    router.refresh()
  }

  return <StatisticsPanel facturas={facturas} onFacturaUpdate={handleFacturaUpdate} />
}
