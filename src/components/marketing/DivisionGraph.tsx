import { divisions } from '../../data/divisions'

// The hero graphic: the three divisions as connected nodes around one hub,
// with small signals travelling the links. Decorative; the divisions are
// named in the page text too. Signals stop for reduced motion (index.css).
const nodes = [
  { x: 200, y: 52, label: 'Build' },
  { x: 52, y: 306, label: 'Operate' },
  { x: 348, y: 306, label: 'Grow' },
]
const hub = { x: 200, y: 214 }

const spoke = (n: { x: number; y: number }) => `M${n.x} ${n.y} L${hub.x} ${hub.y}`
const edge = (a: { x: number; y: number }, b: { x: number; y: number }) => `M${a.x} ${a.y} L${b.x} ${b.y}`

const paths = [
  spoke(nodes[0]),
  spoke(nodes[1]),
  spoke(nodes[2]),
  edge(nodes[0], nodes[2]),
  edge(nodes[2], nodes[1]),
  edge(nodes[1], nodes[0]),
]

export default function DivisionGraph({ className = '' }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 400 372" className={`dgraph h-auto w-full ${className}`} fill="none">
      {/* Links */}
      {paths.map((d, i) => (
        <path key={d} d={d} className={i < 3 ? 'dgraph-spoke' : 'dgraph-edge'} />
      ))}

      {/* Signals travelling the links */}
      {paths.map((d, i) => (
        <circle
          key={`s-${d}`}
          r={i < 3 ? 3.5 : 2.5}
          className={`dgraph-signal ${i % 2 ? 'is-amber' : ''}`}
          style={{ offsetPath: `path('${d}')`, animationDelay: `${i * -0.9}s`, animationDuration: `${3.2 + (i % 3) * 0.7}s` }}
        />
      ))}

      {/* Hub */}
      <circle cx={hub.x} cy={hub.y} r="30" className="dgraph-hub" />
      <path d={`M${hub.x - 13} ${hub.y - 9} L${hub.x} ${hub.y + 12} L${hub.x + 13} ${hub.y - 9}`} className="dgraph-v" />

      {/* Division nodes */}
      {nodes.map((n, i) => (
        <g key={n.label}>
          <circle cx={n.x} cy={n.y} r="46" className="dgraph-ring" />
          <circle cx={n.x} cy={n.y} r="37" className="dgraph-node" />
          <text x={n.x} y={n.y - 3} textAnchor="middle" className="dgraph-num">
            {divisions[i].number}
          </text>
          <text x={n.x} y={n.y + 13} textAnchor="middle" className="dgraph-label">
            {n.label}
          </text>
        </g>
      ))}
    </svg>
  )
}
