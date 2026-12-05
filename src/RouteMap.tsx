import { useEffect, useRef, useState } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import stateOutlines from '../resources/geo/us-states.geojson?url'
import { gallons, unitPrice, type FuelPlan } from './api'

const countryBounds: L.LatLngBoundsExpression = [[25, -125], [49.5, -67]]
const osm = '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'

export function RouteMap({ plan }: { plan: FuelPlan | null }) {
  const mapNode = useRef<HTMLDivElement>(null)
  const map = useRef<L.Map | null>(null)
  const layer = useRef<L.FeatureGroup | null>(null)
  const [tileNotice, setTileNotice] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    const instance = L.map(mapNode.current!, { scrollWheelZoom: false, zoomSnap: 0.5 })
      .fitBounds(countryBounds, { padding: [22, 22] })
    map.current = instance
    layer.current = L.featureGroup().addTo(instance)
    L.control.scale({ metric: false }).addTo(instance)
    const pane = instance.createPane('state-outlines')
    pane.style.zIndex = '250'
    const tiles = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: osm, maxZoom: 19,
    })

    tiles.once('tileerror', async () => {
      try {
        const response = await fetch(stateOutlines, { signal: controller.signal })
        if (!response.ok) throw new Error('State outlines unavailable')
        const geometry = await response.json()
        if (controller.signal.aborted) return
        L.geoJSON(geometry, {
          pane: 'state-outlines', interactive: false, attribution: 'US Census Bureau',
          style: { color: '#9aafad', weight: 1, fillColor: '#f2f5ee', fillOpacity: 1 },
        }).addTo(instance)
        tiles.remove()
        instance.attributionControl.addAttribution(osm)
        setTileNotice('Showing US state outlines while map tiles are unavailable.')
      } catch {
        if (!controller.signal.aborted) setTileNotice('Map tiles are unavailable. Route overlays can still display.')
      }
    }).addTo(instance)

    return () => {
      controller.abort()
      instance.remove()
      map.current = null
      layer.current = null
    }
  }, [])

  useEffect(() => {
    const group = layer.current
    const instance = map.current
    if (!group || !instance) return
    group.clearLayers()
    if (!plan) {
      instance.fitBounds(countryBounds, { padding: [22, 22] })
      return
    }

    const line = L.geoJSON(plan.geometry, { style: { color: '#176647', weight: 5 } }).addTo(group)
    const coordinates = plan.geometry.coordinates
    for (const [position, label] of [[coordinates[0], 'Start'], [coordinates.at(-1), 'Destination']] as const) {
      if (position) L.circleMarker([position[1], position[0]], {
        radius: 6, color: '#17372b', fillColor: 'white', fillOpacity: 1, weight: 3,
      }).bindTooltip(label).addTo(group)
    }

    plan.fuel_stops.forEach((stop, index) => {
      const popup = document.createElement('div')
      const name = document.createElement('strong')
      name.textContent = stop.station_name
      const details = document.createElement('p')
      details.textContent = `${unitPrice.format(Number(stop.price_per_gallon_usd))}/gal · Buy ${gallons.format(stop.gallons_purchased)} gal`
      popup.append(name, details)
      L.marker([stop.latitude, stop.longitude], {
        title: stop.station_name,
        icon: L.divIcon({ className: 'fuel-pin', html: String(index + 1), iconSize: [28, 28] }),
      }).bindPopup(popup).addTo(group)
    })

    if (line.getBounds().isValid()) instance.fitBounds(group.getBounds(), { padding: [38, 38], maxZoom: 12 })
  }, [plan])

  return (
    <>
      <div className="route-map" ref={mapNode} aria-label="Interactive route map" />
      {tileNotice && <p role="status" className="map-notice">{tileNotice}</p>}
    </>
  )
}
