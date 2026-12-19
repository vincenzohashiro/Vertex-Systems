import { powerBank } from '../../data/marketing'
import CtaButton from './CtaButton'
import { Container, stagger, StatusLight } from './site'

// Example values from the device's real status packet (docs/BLE_PROTOCOL.md):
// {"bat":78,"out":1,"lim":80,"ph":65,"rsv":15,"sos":0}
const readout = [
  { label: 'Power bank', value: '78', unit: '%' },
  { label: 'Phone', value: '65', unit: '%' },
  { label: 'Charge limit', value: '80', unit: '%' },
  { label: 'Reserve', value: '15', unit: '%' },
]

export function DeviceReadout() {
  return (
    <figure data-reveal className="rounded-md border border-white/10 bg-band-soft">
      <div className="flex items-center justify-between border-b border-white/10 px-5 py-3.5">
        <span className="text-sm font-semibold text-white">SmartPowerBank</span>
        <span className="flex items-center gap-2 text-sm text-slate-300">
          <span className="h-2 w-2 rounded-full bg-emerald-400" />
          Connected
        </span>
      </div>
      <dl className="grid grid-cols-2">
        {readout.map((item, i) => (
          <div key={item.label} className={`px-5 py-5 ${i % 2 === 0 ? 'border-r border-white/10' : ''} ${i < 2 ? 'border-b border-white/10' : ''}`}>
            <dt className="text-sm text-slate-400">{item.label}</dt>
            <dd className="type-narrow mt-1 text-[3.25rem] font-[620] leading-none text-white">
              {item.value}
              <span className="ml-0.5 text-2xl text-slate-400">{item.unit}</span>
              <span aria-hidden className="mt-4 block h-[3px] bg-white/10">
                <span style={stagger({ i, value: Number(item.value) / 100 })} className="meter block h-full bg-sky" />
              </span>
            </dd>
          </div>
        ))}
      </dl>
      <div className="flex items-center justify-between border-t border-white/10 px-5 py-3.5 text-sm">
        <span className="text-slate-300">USB output on</span>
        <span className="text-slate-400">Emergency watch active</span>
      </div>
      <figcaption className="sr-only">Example of the status the device sends to the phone every 2 seconds.</figcaption>
    </figure>
  )
}

export default function FeaturedDevice() {
  return (
    <section aria-labelledby="featured-title" className="on-ink bg-band text-white">
      <Container className="grid grid-cols-1 gap-14 py-16 sm:py-24 lg:grid-cols-12 lg:gap-10">
        <div data-reveal className="rise lg:col-span-6">
          <StatusLight onInk>Featured project, {powerBank.status.toLowerCase()}</StatusLight>
          <h2 id="featured-title" className="type-wide mt-5 text-[2.4rem] font-[760] leading-[1] sm:text-[3.1rem]">
            {powerBank.title}
          </h2>
          <p className="mt-6 max-w-[52ch] text-[1.0625rem] leading-relaxed text-slate-300">{powerBank.summary}</p>
          <p className="mt-4 max-w-[52ch] text-[1.0625rem] leading-relaxed text-slate-300">
            It is software, systems and hardware in one project. For a private client in the Philippines, we’re building
            the device, its firmware, the Android app and the fall-detection model to work as one system.
          </p>
          <CtaButton to={powerBank.path} surface="dark" variant="inverse" className="mt-9">
            See the project
          </CtaButton>
        </div>

        <div data-reveal style={stagger({ i: 2 })} className="rise lg:col-span-5 lg:col-start-8">
          <DeviceReadout />
          <p className="mt-3 text-sm text-slate-400">
            What the phone sees: the device reports its status over Bluetooth every 2 seconds. Example values.
          </p>
        </div>
      </Container>
    </section>
  )
}
