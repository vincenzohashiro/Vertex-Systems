import { useState } from 'react'
import { Link } from 'react-router-dom'
import { capabilityLayers, inquiryPath, solutionPaths, type CapabilityLayer } from '../../data/marketing'
import { Container, RowArrow, SectionHeader, stagger, ToolList } from './site'

export default function WhatWeBuild() {
  const [active, setActive] = useState<number | null>(null)
  const steps = active === null ? null : solutionPaths[active].steps

  return (
    <section id="build" aria-labelledby="build-title" className="scroll-mt-16 border-t border-line bg-paper-deep">
      <Container className="py-16 sm:py-24">
        <SectionHeader
          title={<span id="build-title">Our solutions</span>}
          lede="Each one solves a specific problem. They deliver the most when they are built to work together."
        />

        <div data-reveal className="rise mt-10">
          <p id="solution-paths" className="text-sm font-semibold text-ink">
            See how they work together
          </p>
          <div role="group" aria-labelledby="solution-paths" className="mt-3 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
            {solutionPaths.map((path, i) => (
              <button
                key={path.label}
                type="button"
                aria-pressed={active === i}
                onClick={() => setActive(active === i ? null : i)}
                className={`min-h-11 cursor-pointer rounded-[4px] border px-4 py-2 text-left text-[0.9375rem] font-medium transition-[color,background-color,border-color,transform] duration-150 active:scale-[0.98] motion-reduce:active:scale-100 ${
                  active === i
                    ? 'border-action bg-action text-white'
                    : 'border-line bg-surface text-ink hover:border-vblue'
                }`}
              >
                {path.label}
              </button>
            ))}
          </div>

          {/* Captions share one grid cell, so switching never moves the columns below. */}
          <div aria-hidden className="mt-4 grid max-w-[70ch] leading-relaxed text-muted">
            <p className={`sol-caption col-start-1 row-start-1 ${active === null ? 'is-active' : ''}`}>
              Pick an example to follow it through our services.
            </p>
            {solutionPaths.map((path, i) => (
              <p key={path.label} className={`sol-caption col-start-1 row-start-1 ${active === i ? 'is-active' : ''}`}>
                {path.summary}
              </p>
            ))}
          </div>
          <p aria-live="polite" className="sr-only">
            {active !== null && `${solutionPaths[active].summary} Services used: ${solutionPaths[active].steps.join(', ')}.`}
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-14 md:grid-cols-3 md:gap-10">
          {capabilityLayers.map((layer, col) => (
            <LayerColumn key={layer.name} layer={layer} col={col} steps={steps} />
          ))}
        </div>
      </Container>
    </section>
  )
}

function LayerColumn({ layer, col, steps }: { layer: CapabilityLayer; col: number; steps: string[] | null }) {
  const involved = steps !== null && layer.services.some((service) => steps.includes(service.name))

  return (
    <div data-reveal style={stagger({ col })}>
      <div aria-hidden className="relative h-0.5">
        <div className="rule-draw absolute inset-0 bg-ink" />
        <div className={`sol-rule-lit absolute inset-0 bg-vblue ${involved ? 'is-lit' : ''}`} />
      </div>

      <div className="rise pt-6" style={stagger({ i: 1 })}>
        <h3 className="type-wide text-[1.9rem] font-[760] leading-none text-ink">{layer.name}</h3>
        {/* Two lines reserved where the columns sit side by side, so the first rows line up. */}
        <p className="mt-3 text-muted md:min-h-[3lh] lg:min-h-[2lh]">{layer.summary}</p>
      </div>

      <ul className="mt-7">
        {layer.services.map((service, i) => {
          const step = steps ? steps.indexOf(service.name) : -1
          const state = step >= 0 ? 'is-lit' : steps ? 'is-quiet' : ''
          return (
            <li key={service.name} className="rise border-t border-line" style={stagger({ i: i + 2 })}>
              <Link
                to={inquiryPath(service.topic)}
                className={`link-row grid grid-cols-[1fr_1.5rem] gap-x-3 py-4 ${state}`}
                style={stagger({ step: Math.max(step, 0) })}
              >
                <h4 className="font-semibold text-ink">{service.name}</h4>
                <span aria-hidden className="relative h-6 w-6">
                  <RowArrow className="absolute inset-0 m-auto" />
                  <span className="sol-step absolute inset-0 grid place-items-center rounded-full bg-action text-[0.8125rem] font-semibold tabular-nums text-white">
                    {step >= 0 ? step + 1 : ''}
                  </span>
                </span>
                <p className="col-span-2 mt-1 text-[0.9375rem] leading-relaxed text-muted">{service.description}</p>
              </Link>
            </li>
          )
        })}
      </ul>

      <div className="rise mt-8" style={stagger({ i: layer.services.length + 2 })}>
        <p className="text-sm font-semibold text-ink">Tools</p>
        <div className="mt-2">
          <ToolList items={layer.tools} />
        </div>
      </div>
    </div>
  )
}
