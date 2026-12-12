import { useEffect, useId, useReducer } from 'react'

// A browser copy of the power bank's decision logic, so visitors can try it.
// Mirrors firmware/SmartPowerBank (config.h): limit cut-off with a 5% resume
// gap, reserve cut-off with a 3% unlock gap, and an impact countdown the
// owner can cancel. The countdown is shortened here; the device default is 30 s.
const LIMIT_HYST = 5
const RESERVE_HYST = 3
const RESERVE = 15
const COUNTDOWN = 10
const LIMIT_OPTIONS = [0, 80, 90]

type Sos = 'idle' | 'countdown' | 'sent'

interface State {
  pack: number
  phone: number
  limit: number
  userOut: boolean
  limitCut: boolean
  reserveCut: boolean
  sos: Sos
  secondsLeft: number
  log: { id: number; text: string }[]
}

type Action =
  | { type: 'phone'; value: number }
  | { type: 'pack'; value: number }
  | { type: 'limit'; value: number }
  | { type: 'toggleOut' }
  | { type: 'impact' }
  | { type: 'tick' }
  | { type: 'safe' }

let logId = 0
const withLog = (state: State, text: string): State => ({
  ...state,
  log: [{ id: ++logId, text }, ...state.log].slice(0, 4),
})

function applyLimit(state: State): State {
  const { phone, limit, limitCut } = state
  if (limit === 0) return limitCut ? withLog({ ...state, limitCut: false }, 'Charge limit off. Charging allowed.') : state
  if (!limitCut && phone >= limit) {
    return withLog({ ...state, limitCut: true }, `Phone reached ${limit}%. Charging stopped to protect its battery.`)
  }
  if (limitCut && phone <= limit - LIMIT_HYST) {
    return withLog({ ...state, limitCut: false }, `Phone dropped to ${phone}%. Charging resumed.`)
  }
  return state
}

function applyReserve(state: State): State {
  const { pack, reserveCut } = state
  if (!reserveCut && pack <= RESERVE) {
    return withLog({ ...state, reserveCut: true }, `Power bank at ${pack}%. The last ${RESERVE}% is held for emergencies.`)
  }
  if (reserveCut && pack >= RESERVE + RESERVE_HYST) {
    return withLog({ ...state, reserveCut: false }, 'Power bank recharged above the reserve. Output unlocked.')
  }
  return state
}

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'phone':
      return applyLimit({ ...state, phone: action.value })
    case 'pack':
      return applyReserve({ ...state, pack: action.value })
    case 'limit':
      return applyLimit({ ...state, limit: action.value })
    case 'toggleOut':
      return withLog({ ...state, userOut: !state.userOut }, state.userOut ? 'You switched the USB output off.' : 'You switched the USB output on.')
    case 'impact':
      if (state.sos === 'countdown') return state
      return withLog(
        { ...state, sos: 'countdown', secondsLeft: COUNTDOWN },
        'Hard impact, then stillness. Beeping and counting down.',
      )
    case 'tick':
      if (state.sos !== 'countdown') return state
      if (state.secondsLeft <= 1) {
        return withLog({ ...state, sos: 'sent', secondsLeft: 0 }, 'No response. Emergency contacts texted with a map link.')
      }
      return { ...state, secondsLeft: state.secondsLeft - 1 }
    case 'safe':
      if (state.sos === 'idle') return state
      return withLog({ ...state, sos: 'idle', secondsLeft: 0 }, state.sos === 'countdown' ? 'Cancelled: “I’m OK.”' : 'Alert cleared.')
  }
}

const initialState: State = {
  pack: 78,
  phone: 65,
  limit: 80,
  userOut: true,
  limitCut: false,
  reserveCut: false,
  sos: 'idle',
  secondsLeft: 0,
  log: [{ id: 0, text: 'Connected. Status arrives every 2 seconds.' }],
}

function outputReason(s: State) {
  if (!s.userOut) return 'Switched off in the app'
  if (s.reserveCut) return 'Holding the emergency reserve'
  if (s.limitCut) return `Phone is at the ${s.limit}% limit`
  return 'Charging the phone'
}

const sliderClass = 'mt-3 w-full accent-[var(--color-vblue)]'

export default function DeviceSimulator() {
  const id = useId()
  const [state, dispatch] = useReducer(reducer, initialState)
  const outputOn = state.userOut && !state.limitCut && !state.reserveCut

  useEffect(() => {
    if (state.sos !== 'countdown') return
    const timer = window.setInterval(() => dispatch({ type: 'tick' }), 1000)
    return () => window.clearInterval(timer)
  }, [state.sos])

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-10">
      {/* The device, as the app sees it */}
      <div className="lg:col-span-6">
        <div className="rounded-md border border-white/10 bg-band-soft">
          <div className="flex items-center justify-between border-b border-white/10 px-5 py-3.5">
            <span className="text-sm font-semibold text-white">SmartPowerBank</span>
            <span className="flex items-center gap-2 text-sm text-slate-300">
              <span
                className={`h-2.5 w-2.5 rounded-full ${
                  state.sos === 'idle' ? 'bg-emerald-400' : state.sos === 'countdown' ? 'led-blink bg-signal' : 'bg-signal'
                }`}
              />
              {state.sos === 'idle' ? 'Normal' : state.sos === 'countdown' ? 'Countdown' : 'SOS sent'}
            </span>
          </div>

          {state.sos === 'idle' ? (
            <dl className="grid grid-cols-2">
              <div className="border-b border-r border-white/10 px-5 py-6">
                <dt className="text-sm text-slate-400">Power bank</dt>
                <dd className="type-narrow mt-1 text-[3.5rem] font-[620] leading-none text-white">
                  {state.pack}
                  <span className="text-2xl text-slate-400">%</span>
                </dd>
              </div>
              <div className="border-b border-white/10 px-5 py-6">
                <dt className="text-sm text-slate-400">Phone</dt>
                <dd className="type-narrow mt-1 text-[3.5rem] font-[620] leading-none text-white">
                  {state.phone}
                  <span className="text-2xl text-slate-400">%</span>
                </dd>
              </div>
              <div className="col-span-2 px-5 py-5">
                <dt className="text-sm text-slate-400">USB output</dt>
                <dd className="mt-1 flex flex-wrap items-baseline gap-x-3">
                  <span className={`type-wide text-2xl font-[740] ${outputOn ? 'text-white' : 'text-slate-500'}`}>
                    {outputOn ? 'On' : 'Off'}
                  </span>
                  <span className="text-slate-300">{outputReason(state)}</span>
                </dd>
              </div>
            </dl>
          ) : (
            <div className="px-5 py-8">
              {state.sos === 'countdown' ? (
                <>
                  <p className="type-wide text-xl font-[720] text-white">Possible accident detected</p>
                  <p className="mt-1 text-slate-300">Alerting your emergency contacts in</p>
                  <p className="type-narrow mt-2 text-[6rem] font-[640] leading-none text-signal" aria-hidden>
                    {state.secondsLeft}
                    <span className="text-3xl text-slate-400"> s</span>
                  </p>
                  <button
                    onClick={() => dispatch({ type: 'safe' })}
                    className="mt-6 h-12 w-full rounded-[4px] bg-white text-base font-semibold text-band hover:bg-slate-200"
                  >
                    I’m OK
                  </button>
                </>
              ) : (
                <>
                  <p className="type-wide text-2xl font-[740] text-white">Emergency contacts texted</p>
                  <p className="mt-3 max-w-[46ch] text-slate-300">
                    Nobody cancelled, so the phone sends each emergency contact a text with a map link to its current
                    location. Text sending ships in the final milestone.
                  </p>
                  <button
                    onClick={() => dispatch({ type: 'safe' })}
                    className="mt-6 h-11 rounded-[4px] border border-white/25 px-5 font-semibold text-white hover:border-white"
                  >
                    Clear alert
                  </button>
                </>
              )}
            </div>
          )}
        </div>

        <ol aria-live="polite" aria-label="Device events" className="mt-5 space-y-2">
          {state.log.map((entry, i) => (
            <li key={entry.id} className={`text-sm ${i === 0 ? 'text-white' : 'text-slate-500'}`}>
              {entry.text}
            </li>
          ))}
        </ol>
      </div>

      {/* Controls */}
      <div className="space-y-7 lg:col-span-5 lg:col-start-8">
        <div>
          <label htmlFor={`${id}-phone`} className="flex justify-between text-sm font-semibold text-white">
            Phone battery <span className="type-narrow font-normal text-slate-300">{state.phone}%</span>
          </label>
          <input
            id={`${id}-phone`}
            type="range"
            min={0}
            max={100}
            value={state.phone}
            onChange={(e) => dispatch({ type: 'phone', value: Number(e.target.value) })}
            className={sliderClass}
          />
          <p className="mt-1 text-sm text-slate-400">Drag past the limit and charging stops; drag back 5% below and it resumes.</p>
        </div>

        <div>
          <label htmlFor={`${id}-pack`} className="flex justify-between text-sm font-semibold text-white">
            Power bank battery <span className="type-narrow font-normal text-slate-300">{state.pack}%</span>
          </label>
          <input
            id={`${id}-pack`}
            type="range"
            min={0}
            max={100}
            value={state.pack}
            onChange={(e) => dispatch({ type: 'pack', value: Number(e.target.value) })}
            className={sliderClass}
          />
          <p className="mt-1 text-sm text-slate-400">At {RESERVE}% or less, the rest is kept for emergencies.</p>
        </div>

        <fieldset>
          <legend className="text-sm font-semibold text-white">Charge limit</legend>
          <div className="mt-3 inline-flex rounded-[4px] border border-white/20 p-0.5">
            {LIMIT_OPTIONS.map((value) => (
              <button
                key={value}
                aria-pressed={state.limit === value}
                onClick={() => dispatch({ type: 'limit', value })}
                className={`h-9 min-w-16 rounded-[3px] px-3 text-sm font-semibold transition-colors ${
                  state.limit === value ? 'bg-white text-band' : 'text-slate-300 hover:text-white'
                }`}
              >
                {value === 0 ? 'Off' : `${value}%`}
              </button>
            ))}
          </div>
        </fieldset>

        <div className="flex flex-wrap gap-3 border-t border-white/10 pt-7">
          <button
            onClick={() => dispatch({ type: 'toggleOut' })}
            aria-pressed={state.userOut}
            className="h-11 rounded-[4px] border border-white/25 px-5 font-semibold text-white hover:border-white"
          >
            {state.userOut ? 'Switch output off' : 'Switch output on'}
          </button>
          <button
            onClick={() => dispatch({ type: 'impact' })}
            disabled={state.sos !== 'idle'}
            className="h-11 rounded-[4px] bg-signal px-5 font-semibold text-band hover:brightness-110 disabled:opacity-40"
          >
            Simulate a fall
          </button>
        </div>
        <p className="text-sm text-slate-400">
          The countdown is {COUNTDOWN} seconds here. On the device it’s 30 by default, adjustable from 10 to 120.
        </p>
      </div>
    </div>
  )
}
