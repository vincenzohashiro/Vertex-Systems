import { capabilityLayers } from '../../data/marketing'
import { Container, SectionHeader, ToolList } from './site'

export default function WhatWeBuild() {
  return (
    <section id="build" aria-labelledby="build-title" className="scroll-mt-16 border-t border-line bg-paper-deep">
      <Container className="py-24">
        <SectionHeader
          title={<span id="build-title">What we build</span>}
          lede="Software, systems and hardware, built by the same two people. Most projects need two of these; the power bank needs all three."
        />

        <div className="mt-14 grid grid-cols-1 gap-14 md:grid-cols-3 md:gap-10">
          {capabilityLayers.map((layer) => (
            <div key={layer.name} className="border-t-2 border-ink pt-6">
              <h3 className="type-wide text-[1.9rem] font-[760] leading-none text-ink">{layer.name}</h3>
              <p className="mt-3 text-muted">{layer.summary}</p>
              <ul className="mt-7">
                {layer.items.map((item) => (
                  <li key={item} className="flex gap-3 border-t border-line py-2.5 text-ink">
                    <span aria-hidden className="mt-[0.6em] h-[7px] w-[7px] shrink-0 rounded-full bg-vblue" />
                    {item}
                  </li>
                ))}
              </ul>
              <p className="mt-8 text-sm font-semibold text-ink">Tools</p>
              <div className="mt-2">
                <ToolList items={layer.tools} />
              </div>
            </div>
          ))}
        </div>
      </Container>
    </section>
  )
}
