import type { Factura } from "@/lib/types"

export function calculateStatistics(values: number[]) {
  const validValues = values.filter((v) => v != null && !isNaN(v) && v >= 0)

  if (validValues.length === 0) {
    return {
      n: 0,
      media: 0,
      mediana: 0,
      desviacionEstandar: 0,
      varianza: 0,
      coeficienteVariacion: 0,
      minimo: 0,
      maximo: 0,
      q1: 0,
      q3: 0,
      iqr: 0,
    }
  }

  const sorted = [...validValues].sort((a, b) => a - b)
  const n = sorted.length
  const media = sorted.reduce((a, b) => a + b, 0) / n
  const mediana = n % 2 === 0 ? (sorted[n / 2 - 1] + sorted[n / 2]) / 2 : sorted[Math.floor(n / 2)]

  const varianza = sorted.reduce((sum, val) => sum + Math.pow(val - media, 2), 0) / n
  const desviacionEstandar = Math.sqrt(varianza)

  const coeficienteVariacion = media !== 0 ? desviacionEstandar / media : 0

  const minimo = sorted[0]
  const maximo = sorted[n - 1]

  const q1Index = Math.floor(n * 0.25)
  const q3Index = Math.floor(n * 0.75)
  const q1 = sorted[q1Index] ?? minimo
  const q3 = sorted[q3Index] ?? maximo
  const iqr = q3 - q1

  return {
    n,
    media: Number(media.toFixed(2)),
    mediana: Number(mediana.toFixed(2)),
    desviacionEstandar: Number(desviacionEstandar.toFixed(2)),
    varianza: Number(varianza.toFixed(2)),
    coeficienteVariacion: Number(coeficienteVariacion.toFixed(4)),
    minimo: Number(minimo.toFixed(2)),
    maximo: Number(maximo.toFixed(2)),
    q1: Number(q1.toFixed(2)),
    q3: Number(q3.toFixed(2)),
    iqr: Number(iqr.toFixed(2)),
  }
}

export function detectSignificantChanges(
  values: Array<{ periodo: string; value: number }>,
  threshold = 2,
): Array<{ desde: string; hasta: string; cambio: number; porcentaje: number; esSignificativo: boolean }> {
  if (values.length < 2) return []

  const changes: Array<{ desde: string; hasta: string; cambio: number; porcentaje: number; esSignificativo: boolean }> =
    []
  const allChanges: number[] = []

  // First pass: calculate all changes
  for (let i = 1; i < values.length; i++) {
    const prev = values[i - 1]
    const curr = values[i]
    if (prev.value > 0) {
      allChanges.push(curr.value - prev.value)
    }
  }

  // Calculate stats on changes
  const changeStats = calculateStatistics(allChanges.map(Math.abs))

  // Second pass: identify significant changes (z-score > threshold)
  for (let i = 1; i < values.length; i++) {
    const prev = values[i - 1]
    const curr = values[i]
    const cambio = curr.value - prev.value
    const porcentaje = prev.value > 0 ? (cambio / prev.value) * 100 : 0

    // Use z-score to determine if change is significant
    const zScore = changeStats.desviacionEstandar > 0 ? Math.abs(cambio) / changeStats.desviacionEstandar : 0

    const esSignificativo = zScore > threshold

    if (esSignificativo) {
      changes.push({
        desde: prev.periodo,
        hasta: curr.periodo,
        cambio,
        porcentaje,
        esSignificativo,
      })
    }
  }

  return changes
}

export function detectOutliers(values: number[], method: "iqr" | "zscore" = "iqr", sensitivity = 1.5) {
  const validIndexedValues = values
    .map((v, i) => ({ value: v, index: i }))
    .filter((item) => item.value != null && !isNaN(item.value) && item.value >= 0)

  if (validIndexedValues.length === 0) return []

  const validValues = validIndexedValues.map((item) => item.value)
  const stats = calculateStatistics(validValues)

  if (method === "iqr") {
    const lowerBound = stats.q1 - sensitivity * stats.iqr
    const upperBound = stats.q3 + sensitivity * stats.iqr
    return validIndexedValues.map((item) => ({
      index: item.index,
      value: item.value,
      isOutlier: item.value < lowerBound || item.value > upperBound,
    }))
  } else {
    // Z-score method
    return validIndexedValues.map((item) => {
      const zScore =
        stats.desviacionEstandar === 0 ? 0 : Math.abs((item.value - stats.media) / stats.desviacionEstandar)
      return { index: item.index, value: item.value, isOutlier: zScore > sensitivity }
    })
  }
}

export function calculateTrend(values: number[]): { slope: number; trend: "up" | "down" | "stable" } {
  if (values.length < 2) return { slope: 0, trend: "stable" }

  const n = values.length
  const xMean = (n - 1) / 2
  const yMean = values.reduce((a, b) => a + b, 0) / n

  let numerator = 0
  let denominator = 0

  for (let i = 0; i < n; i++) {
    numerator += (i - xMean) * (values[i] - yMean)
    denominator += Math.pow(i - xMean, 2)
  }

  const slope = denominator === 0 ? 0 : numerator / denominator
  const trend = Math.abs(slope) < 0.01 ? "stable" : slope > 0 ? "up" : "down"

  return { slope: Number(slope.toFixed(4)), trend }
}

export function groupFacturasByPeriod(facturas: Factura[]): Record<string, Factura[]> {
  return facturas.reduce(
    (acc, factura) => {
      const key = factura.periodo
      if (!acc[key]) acc[key] = []
      acc[key].push(factura)
      return acc
    },
    {} as Record<string, Factura[]>,
  )
}

export function groupFacturasByService(facturas: Factura[]): Record<string, Factura[]> {
  return facturas.reduce(
    (acc, factura) => {
      const key = factura.tipo_servicio
      if (!acc[key]) acc[key] = []
      acc[key].push(factura)
      return acc
    },
    {} as Record<string, Factura[]>,
  )
}

export function getConsumoValue(factura: Factura): number {
  if (factura.tipo_servicio === "electricidad") {
    return factura.consumo_kwh ?? 0
  }
  return factura.consumo_m3 ?? 0
}

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value)
}

export function formatNumber(value: number, decimals = 2): string {
  return new Intl.NumberFormat("es-CO", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value)
}
