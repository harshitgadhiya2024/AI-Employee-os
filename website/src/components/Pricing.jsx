import { Check, Zap } from 'lucide-react'

const plans = [
  {
    name: 'Starter',
    price: 299,
    tagline: 'For solo founders & small teams',
    color: 'border-[#1C1C24]',
    badge: null,
    agents: '2 AI Employees (any roles)',
    features: [
      '50 tasks / month',
      'GitHub integration',
      'In-app approval workflow',
      '7-day task history',
      'Self-healing loop',
      'Auto documentation',
      'Community support',
    ],
    cta: 'Start free trial',
    ctaStyle: 'bg-[#1C1C28] hover:bg-[#252530] border border-[#2A2A38] text-white',
  },
  {
    name: 'Team',
    price: 999,
    tagline: 'For early-stage startups',
    color: 'border-purple-600/50',
    badge: 'Most popular',
    agents: '5 AI Employees (all roles)',
    features: [
      '200 tasks / month',
      'GitHub + Slack integration',
      'Slack approval buttons',
      '30-day task history',
      'Multi-agent parallel tasks',
      'Long-term memory (project)',
      'PR follow-up automation',
      'Email support (<24h)',
    ],
    cta: 'Start free trial',
    ctaStyle: 'bg-purple-600 hover:bg-purple-500 text-white glow-purple',
  },
  {
    name: 'Growth',
    price: 2999,
    tagline: 'For scaling engineering teams',
    color: 'border-[#1C1C24]',
    badge: null,
    agents: '12 AI Employees',
    features: [
      '500 tasks / month',
      'All integrations (GitHub, Slack, Jira, Linear)',
      'Custom approval workflows',
      '90-day history + audit logs',
      'Company-wide memory',
      'Pre-commit security scanning',
      'Multi-region support',
      'Dedicated Slack channel',
    ],
    cta: 'Start free trial',
    ctaStyle: 'bg-[#1C1C28] hover:bg-[#252530] border border-[#2A2A38] text-white',
  },
  {
    name: 'Enterprise',
    price: null,
    tagline: 'For large teams and agencies',
    color: 'border-[#1C1C24]',
    badge: null,
    agents: 'Unlimited AI Employees',
    features: [
      'Unlimited tasks',
      'All integrations + Custom MCP',
      'Private / on-premise deployment',
      'SAML / SSO',
      'SOC 2 / HIPAA compliance',
      '99.9% SLA uptime guarantee',
      'Custom model fine-tuning',
      'Dedicated Customer Success',
    ],
    cta: 'Talk to us',
    ctaStyle: 'bg-[#1C1C28] hover:bg-[#252530] border border-[#2A2A38] text-white',
  },
]

export default function Pricing() {
  return (
    <section id="pricing" className="py-28 bg-[#0A0A0F]">
      <div className="max-w-7xl mx-auto px-6">
        <div className="text-center mb-16">
          <div className="inline-block bg-[#1C1C28] border border-[#2A2A38] rounded-full px-4 py-1.5 text-xs text-purple-400 font-medium mb-4">
            Pricing
          </div>
          <h2 className="text-4xl md:text-5xl font-black text-white tracking-tight">
            Hire your AI team
          </h2>
          <p className="text-slate-400 mt-4 max-w-xl mx-auto text-lg">
            Pay per AI employee, like real hiring. Cancel any time. No per-token billing.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {plans.map((plan) => (
            <div
              key={plan.name}
              className={`relative bg-[#0F0F14] border ${plan.color} rounded-2xl p-6 flex flex-col card-hover ${
                plan.badge ? 'glow-purple' : ''
              }`}
            >
              {plan.badge && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-purple-600 text-white text-xs font-bold px-4 py-1 rounded-full">
                  {plan.badge}
                </div>
              )}

              <div className="mb-5">
                <div className="text-white font-bold text-lg">{plan.name}</div>
                <div className="text-slate-500 text-xs mt-0.5">{plan.tagline}</div>
              </div>

              <div className="mb-5">
                {plan.price ? (
                  <div className="flex items-baseline gap-1">
                    <span className="text-4xl font-black text-white">${plan.price}</span>
                    <span className="text-slate-500 text-sm">/month</span>
                  </div>
                ) : (
                  <div className="text-3xl font-black text-white">Custom</div>
                )}
                <div className="flex items-center gap-1.5 mt-2 text-xs text-purple-400">
                  <Zap size={11} />
                  {plan.agents}
                </div>
              </div>

              <ul className="space-y-2.5 flex-1 mb-6">
                {plan.features.map(f => (
                  <li key={f} className="flex items-start gap-2 text-xs text-slate-400">
                    <Check size={13} className="text-purple-400 flex-shrink-0 mt-0.5" />
                    {f}
                  </li>
                ))}
              </ul>

              <a
                href="#"
                className={`text-sm font-semibold text-center py-3 rounded-xl transition-all duration-200 ${plan.ctaStyle}`}
              >
                {plan.cta}
              </a>
            </div>
          ))}
        </div>

        <p className="text-center text-xs text-slate-600 mt-8">
          All plans include a 14-day free trial. No credit card required. Extra tasks at $5/task.
        </p>
      </div>
    </section>
  )
}
