import {
  Brain, RefreshCw, ShieldCheck, GitMerge,
  Bell, Plug, FileText, Users
} from 'lucide-react'

const features = [
  {
    icon: Brain,
    title: 'Long-term Memory',
    desc: 'Agents remember your codebase, coding standards, past decisions, and preferred libraries. The longer you use AI Employee OS, the smarter your team gets — specific to YOUR company.',
    color: 'text-purple-400',
    bg: 'bg-purple-500/10',
  },
  {
    icon: RefreshCw,
    title: 'Self-Healing Execution',
    desc: 'When code breaks, agents analyze the traceback, fix the error, and retry — up to 8 times before escalating to you. Import errors, test failures, port conflicts — all resolved autonomously.',
    color: 'text-cyan-400',
    bg: 'bg-cyan-500/10',
  },
  {
    icon: ShieldCheck,
    title: 'Pre-Commit Security',
    desc: 'Every single commit is scanned for secrets, API keys, CVEs, and OWASP Top 10 vulnerabilities before touching GitHub. Sensitive data never reaches version control.',
    color: 'text-green-400',
    bg: 'bg-green-500/10',
  },
  {
    icon: GitMerge,
    title: 'PR Follow-Up Agent',
    desc: 'When human reviewers leave comments on PRs, agents read them, implement the fix, push the update, and reply to the comment thread. Zero manager intervention needed.',
    color: 'text-orange-400',
    bg: 'bg-orange-500/10',
  },
  {
    icon: Bell,
    title: 'Smart Approval System',
    desc: 'Agents auto-approve low-risk actions (standard packages, test files) and only ask you for critical decisions (new dependencies, credentials, architecture changes). One Slack click to approve.',
    color: 'text-yellow-400',
    bg: 'bg-yellow-500/10',
  },
  {
    icon: Plug,
    title: 'MCP-Native Architecture',
    desc: 'Every integration — GitHub, Slack, Jira, Playwright, your internal APIs — is an MCP server. Plug in any tool instantly. No custom code required. The ecosystem grows with you.',
    color: 'text-pink-400',
    bg: 'bg-pink-500/10',
  },
  {
    icon: FileText,
    title: 'Auto Documentation',
    desc: 'Every completed task generates structured documentation: what was built, what decisions were made, what tests were written, and what was intentionally skipped. Your codebase stays self-documented.',
    color: 'text-blue-400',
    bg: 'bg-blue-500/10',
  },
  {
    icon: Users,
    title: 'Multi-Agent Orchestration',
    desc: 'Complex features that span backend, frontend, QA, and DevOps run as coordinated parallel workflows. Agents collaborate, resolve conflicts, and deliver in less time than a single human.',
    color: 'text-violet-400',
    bg: 'bg-violet-500/10',
  },
]

export default function Features() {
  return (
    <section id="features" className="py-28 bg-[#0A0A0F]">
      <div className="max-w-7xl mx-auto px-6">
        <div className="text-center mb-16">
          <div className="inline-block bg-[#1C1C28] border border-[#2A2A38] rounded-full px-4 py-1.5 text-xs text-purple-400 font-medium mb-4">
            Platform Features
          </div>
          <h2 className="text-4xl md:text-5xl font-black text-white tracking-tight">
            Built for reliability, not demos
          </h2>
          <p className="text-slate-400 mt-4 max-w-xl mx-auto text-lg">
            Every feature is designed around one question: would a real employee do this?
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {features.map((f) => {
            const Icon = f.icon
            return (
              <div
                key={f.title}
                className="bg-[#0F0F14] border border-[#1C1C24] rounded-2xl p-5 card-hover"
              >
                <div className={`w-10 h-10 rounded-xl ${f.bg} flex items-center justify-center mb-4`}>
                  <Icon size={20} className={f.color} />
                </div>
                <h3 className="text-white font-bold text-base mb-2">{f.title}</h3>
                <p className="text-slate-500 text-sm leading-relaxed">{f.desc}</p>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
