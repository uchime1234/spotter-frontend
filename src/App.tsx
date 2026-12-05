import { useState, type FormEvent } from 'react'
import { CircleAlert, Crosshair, FlaskConical, Fuel, Gauge, MapPin, Navigation, Route, Wallet } from 'lucide-react'
import { calculateRoute, demo, gallons, money, number, unitPrice, type FuelPlan } from './api'
import { RouteMap } from './RouteMap'

export function App() {
  const [start, setStart] = useState('')
  const [finish, setFinish] = useState('')
  const [plan, setPlan] = useState<FuelPlan | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (loading) return
    setError('')
    setPlan(null)
    setLoading(true)
    try {
      setPlan(await calculateRoute(start, finish))
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not calculate the route.')
    } finally {
      setLoading(false)
    }
  }

  const filled = plan?.fuel_stops.reduce((total, stop) => total + stop.gallons_purchased, 0)
  const capacity = plan?.tank_gallons ?? 50
  const mpg = plan?.miles_per_gallon ?? 10
  const synthetic = plan?.catalog_mode === 'synthetic'

  return (
    <>
      <header className="topbar">
        <div className="shell flex items-center justify-between gap-4">
          <div className="brand flex items-center gap-3">
            <div className="brand-icon"><Route size={22} aria-hidden /></div>
            <span>spotter<span className="brand-dot">.</span></span>
          </div>
          {plan && <span className="header-status">{synthetic ? 'Synthetic demo' : 'Authorized station data'}</span>}
        </div>
      </header>

      <main className="shell pb-12">
        <div className="intro">
          <h1>Fuel route planner</h1>
          <p>Map your drive, find fuel stops, and see what you’ll spend along the way.</p>
        </div>

        <div className="workspace grid gap-5">
          <section className="panel trip-panel" aria-labelledby="trip-heading">
            <div className="section-heading">
              <h2 id="trip-heading">Plan your trip</h2>
              <p>Use a US street address or latitude, longitude.</p>
            </div>

            <form className="grid gap-4" onSubmit={submit} aria-busy={loading}>
              <label className="field">
                <span><Crosshair size={16} aria-hidden /> Start</span>
                <input value={start} onChange={(event) => setStart(event.target.value)} placeholder="e.g. 36.154, -95.9928" required maxLength={250} />
              </label>
              <label className="field">
                <span><MapPin size={16} aria-hidden /> Destination</span>
                <input value={finish} onChange={(event) => setFinish(event.target.value)} placeholder="e.g. 39.1031, -84.512" required maxLength={250} />
              </label>
              <div className="grid gap-2">
                <button className="primary" disabled={loading} type="submit">
                  {loading ? <span className="spinner" /> : <Navigation size={17} aria-hidden />}
                  {loading ? 'Calculating…' : 'Calculate route'}
                </button>
                <button className="secondary" type="button" disabled={loading} onClick={() => {
                  setStart(demo.start)
                  setFinish(demo.finish)
                  setError('')
                }}><FlaskConical size={16} aria-hidden /> Use demo coordinates</button>
              </div>
              {error && <p className="form-error flex gap-2" role="alert"><CircleAlert size={18} className="shrink-0" aria-hidden />{error}</p>}
            </form>

            <div className="vehicle">
              <h3 className="flex items-center gap-2"><Gauge size={17} aria-hidden /> Vehicle profile</h3>
              <dl className="grid grid-cols-3 gap-2">
                <div><dt>Range</dt><dd>{number.format(capacity * mpg)} <small>mi</small></dd></div>
                <div><dt>Tank</dt><dd>{capacity} <small>gal</small></dd></div>
                <div><dt>Efficiency</dt><dd>{mpg} <small>MPG</small></dd></div>
              </dl>
              <p>Starts with {plan?.initial_gallons ?? capacity} gallons. Costs cover fuel purchased during this trip.</p>
            </div>
          </section>

          <section className="panel map-panel" aria-labelledby="map-heading">
            <div className="map-heading flex flex-wrap items-center justify-between gap-3">
              <div className="section-heading"><h2 id="map-heading">Route map</h2><p>Driving route and planned fuel stops</p></div>
              <span className="map-status" role="status">{loading ? 'Finding route…' : plan ? `${plan.fuel_stops.length} fuel ${plan.fuel_stops.length === 1 ? 'stop' : 'stops'}` : 'Awaiting route'}</span>
            </div>
            <RouteMap plan={plan} />
            <div className="map-footer flex flex-wrap items-center justify-between gap-3">
              <div className="legend flex gap-5"><span><i className="route-key" /> Route</span><span><i className="fuel-key" /> Fuel stop</span></div>
              <p>{synthetic ? 'Synthetic route for demonstration only.' : 'Station detours are estimates.'}</p>
            </div>
          </section>
        </div>

        <section className="summary" aria-labelledby="summary-heading">
          <h2 id="summary-heading">Trip summary</h2>
          <dl className="metric-grid grid gap-3" aria-live="polite">
            <div className="panel metric"><dt><Route size={17} aria-hidden /> Route distance</dt><dd>{plan ? number.format(plan.route_miles) : '—'} <small>mi</small></dd></div>
            <div className="panel metric"><dt><MapPin size={17} aria-hidden /> With estimated detours</dt><dd>{plan ? number.format(plan.total_miles_estimate) : '—'} <small>mi</small></dd></div>
            <div className="panel metric"><dt><Fuel size={17} aria-hidden /> Fuel to purchase</dt><dd>{filled === undefined ? '—' : gallons.format(filled)} <small>gal</small></dd></div>
            <div className="panel metric cost"><dt><Wallet size={17} aria-hidden /> Estimated purchase cost</dt><dd>{plan ? money.format(Number(plan.estimated_fuel_purchases_usd)) : '—'}</dd></div>
          </dl>
        </section>

        <section className="panel stops" aria-labelledby="stops-heading">
          <h2 id="stops-heading">Planned fuel stops</h2>
          {plan?.fuel_stops.length ? (
            <ol className="divide-y divide-slate-100">
              {plan.fuel_stops.map((stop, index) => (
                <li key={`${stop.opis_station_id}-${index}`} className="stop-row flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="stop-number">{index + 1}</span>
                    <div><strong>{stop.station_name}</strong><p>Mile {number.format(stop.route_mile)} · {number.format(stop.round_trip_detour_miles_estimate)} mi estimated detour</p></div>
                  </div>
                  <strong>{gallons.format(stop.gallons_purchased)} gal · {unitPrice.format(Number(stop.price_per_gallon_usd))}/gal</strong>
                </li>
              ))}
            </ol>
          ) : <p>{plan ? 'No fuel purchases are needed for this route.' : 'Calculate a route to see where to refuel.'}</p>}
        </section>
      </main>
    </>
  )
}
