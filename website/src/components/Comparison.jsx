import { Check, X, Minus } from 'lucide-react'

const competitors = ['AI Employee OS', 'Devin', 'Factory', 'GitHub Copilot', 'CodeRabbit']

const rows = [
  { feature: 'Full AI team (8 roles)', values: [true, false, false, false, false] },
  { feature: 'Backend + Frontend + QA + DevOps', values: [true, false, false, false, false] },
  { feature: 'Manager dashboard', values: [true, false, false, false, false] },
  { feature: 'Slack approval workflow', values: [true, false, null, false, false] },
  { feature: 'Jira / Linear sync', values: [true, false, true, false, false] },
  { feature: 'Self-healing execution loop', values: [true, true, false, false, false] },
  { feature: 'Pre-commit security scanning', values: [true, false, false, false, false] },
  { feature: 'PR follow-up & comment response', values: [true, true, false, false, false] },
  { feature: 'Long-term codebase memory', values: [true, true, true, false, false] },
  { feature: 'MCP-native integrations', values: [true, false, false, false, false] },
  { feature: 'Auto task documentation', values: [true, false, false, false, false] },
  { feature: 'Multi-agent parallel execution', values: [true, false, true, false, false] },
  { feature: 'Isolated execution sandboxes', values: [true, true, true, false, false] },
  { feature: 'Pricing like hiring (per agent/month)', values: [true, false, false, false, false] },
]

function Cell({ value, highlight }) {
  if (value === true) return <Check size={16} className={highlight ? 'text-purple-400 mx-auto' : 'text-green-400 mx-auto'} />
  if (value === false) return <X size={16} className="text-slate-700 mx-auto" />
  return <Minus size={16} className="text-slate-600 mx-auto" />
}

export default function Comparison() {
  return (
    <section id="compare" className="py-28 max-w-7xl mx-auto px-6">
      <div className="text-center mb-16">
        <div className="inline-block bg-[#1C1C28] border border-[#2A2A38] rounded-full px-4 py-1.5 text-xs text-purple-400 font-medium mb-4">
          Comparison
        </div>
        <h2 className="text-4xl md:text-5xl font-black text-white tracking-tight">
          We're not just another AI coder
        </h2>
        <p className="text-slate-400 mt-4 max-w-xl mx-auto text-lg">
          Others automate one role. We replace the whole team.
        </p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr>
              <th className="text-left text-slate-500 font-medium pb-4 pr-8 w-56">Feature</th>
              {competitors.map((c, i) => (
                <th
                  key={c}
                  className={`pb-4 text-center font-semibold px-4 ${
                    i === 0
                      ? 'text-white bg-purple-600/15 rounded-t-xl border-t border-l border-r border-purple-600/30'
                      : 'text-slate-500'
                  }`}
                >
                  {i === 0 ? (
                    <div className="flex flex-col items-center gap-1">
                      <span>{c}</span>
                      <span className="text-xs text-purple-400 font-normal bg-purple-600/20 rounded-full px-2 py-0.5">You're here</span>
                    </div>
                  ) : c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, ri) => (
              <tr
                key={row.feature}
                className="border-t border-[#1C1C24] hover:bg-[#0F0F14] transition-colors"
              >
                <td className="py-3 pr-8 text-slate-400">{row.feature}</td>
                {row.values.map((val, ci) => (
                  <td
                    key={ci}
                    className={`py-3 text-center px-4 ${
                      ci === 0
                        ? `bg-purple-600/10 border-l border-r border-purple-600/20 ${ri === rows.length - 1 ? 'rounded-b-xl border-b border-purple-600/30' : ''}`
                        : ''
                    }`}
                  >
                    <Cell value={val} highlight={ci === 0} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}
