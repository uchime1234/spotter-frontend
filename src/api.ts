type Endpoint = string | { latitude: number; longitude: number }

export type FuelStop = {
  opis_station_id: string
  station_name: string
  latitude: number
  longitude: number
  route_mile: number
  round_trip_detour_miles_estimate: number
  gallons_purchased: number
  price_per_gallon_usd: string
}

export type FuelPlan = {
  geometry: GeoJSON.LineString
  route_miles: number
  total_miles_estimate: number
  estimated_fuel_purchases_usd: string
  tank_gallons: number
  initial_gallons: number
  miles_per_gallon: number
  catalog_mode: 'synthetic' | 'configured'
  catalog_verified_stations: number
  fuel_stops: FuelStop[]
}

export const demo = {
  start: '36.154, -95.9928',
  finish: '39.1031, -84.512',
}

function endpoint(value: string, label: string): Endpoint {
  const input = value.trim()
  if (!input) throw new Error(`Enter a ${label.toLowerCase()} address or coordinates.`)

  const decimal = '[+-]?(?:\\d+(?:\\.\\d*)?|\\.\\d+)'
  const match = input.match(new RegExp(`^(${decimal})\\s*,\\s*(${decimal})$`))
  if (!match) return input

  const latitude = Number(match[1])
  const longitude = Number(match[2])
  if (Math.abs(latitude) > 90 || Math.abs(longitude) > 180) {
    throw new Error(`${label} coordinates are out of range. Enter latitude (−90 to 90), longitude (−180 to 180).`)
  }
  return { latitude, longitude }
}

function errorMessage(value: unknown): string {
  if (typeof value === 'string') return value
  if (value && typeof value === 'object') return Object.values(value).map(errorMessage).filter(Boolean).join(' ')
  return ''
}

export async function calculateRoute(start: string, finish: string): Promise<FuelPlan> {
  const payload = { start: endpoint(start, 'Start'), finish: endpoint(finish, 'Destination') }
  let response: Response
  try {
    response = await fetch('/api/v1/fuel-routes/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(payload),
    })
  } catch {
    throw new Error('Could not reach the route service. Check that Django is running and try again.')
  }

  const data = await response.json().catch(() => null)
  if (!response.ok) {
    const detail = errorMessage(data?.detail)
    const fields = [data?.start && `Start: ${errorMessage(data.start)}`,
      data?.finish && `Destination: ${errorMessage(data.finish)}`].filter(Boolean).join(' ')
    throw new Error(detail || fields || `The route service returned HTTP ${response.status}. Check the Django server and try again.`)
  }
  if (!data?.geometry || !Array.isArray(data.fuel_stops)) {
    throw new Error('The route service returned an incomplete plan.')
  }
  return data
}

export const number = new Intl.NumberFormat('en-US', { maximumFractionDigits: 3 })
export const gallons = new Intl.NumberFormat('en-US', { maximumFractionDigits: 4 })
export const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })
export const unitPrice = new Intl.NumberFormat('en-US', {
  style: 'currency', currency: 'USD', maximumFractionDigits: 4,
})
