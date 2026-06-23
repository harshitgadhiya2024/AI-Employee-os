import {
  Code2, Layout, TestTube, Server, Shield, Eye, BrainCircuit, GitBranch
} from 'lucide-react'

const agents = [
  {
    name: 'Ben',
    role: 'Backend Engineer',
    icon: Code2,
    color: 'from-purple-600 to-purple-800',
    glow: 'rgba(124,58,237,0.25)',
    skills: ['FastAPI · Django · NestJS', 'PostgreSQL · Redis', 'REST API · Auth · Tests'],
    desc: 'Writes production-grade server code, designs DB schemas, runs pytest suites, and auto-fixes errors.',
    status: 'Working on TASK-247',
    statusColor: 'text-green-400',
  },
  {
    name: 'Faye',
    role: 'Frontend Engineer',
    icon: Layout,
    color: 'from-orange-600 to-pink-700',
    glow: 'rgba(249,115,22,0.2)',
    skills: ['React · Next.js · Vue', 'TypeScript · Tailwind', 'Responsive · Accessible'],
    desc: 'Builds pixel-perfect UIs, connects to APIs, writes component tests, and does visual verification via screenshots.',
    status: 'Idle',
    statusColor: 'text-slate-500',
  },
  {
    name: 'Quinn',
    role: 'QA Engineer',
    icon: TestTube,
    color: 'from-cyan-600 to-blue-700',
    glow: 'rgba(6,182,212,0.2)',
    skills: ['Playwright · Pytest · Jest', 'E2E · Integration · Unit', 'Edge cases · Security tests'],
    desc: 'Writes and runs exhaustive tests including edge cases, accessibility checks, and screenshot comparison.',
    status: 'Running 18 tests',
    statusColor: 'text-cyan-400',
  },
  {
    name: 'Dev',
    role: 'DevOps Engineer',
    icon: Server,
    color: 'from-green-600 to-teal-700',
    glow: 'rgba(22,163,74,0.2)',
    skills: ['Docker · Kubernetes', 'GitHub Actions · CI/CD', 'Nginx · Health checks'],
    desc: 'Manages Docker environments, writes CI/CD pipelines, and validates deployment health after every task.',
    status: 'Idle',
    statusColor: 'text-slate-500',
  },
  {
    name: 'Sam',
    role: 'Security Engineer',
    icon: Shield,
    color: 'from-red-600 to-rose-800',
    glow: 'rgba(220,38,38,0.2)',
    skills: ['Secret scanning · SAST', 'Dependency audit · CVE', 'OWASP · License checks'],
    desc: 'Runs on every commit. Blocks secrets, detects vulnerabilities, and scans dependencies before any push reaches GitHub.',
    status: 'Scanning commit',
    statusColor: 'text-red-400',
  },
  {
    name: 'Rex',
    role: 'Code Reviewer',
    icon: Eye,
    color: 'from-yellow-600 to-amber-700',
    glow: 'rgba(234,179,8,0.2)',
    skills: ['Logic bugs · Performance', 'Architecture · Patterns', 'Inline PR comments'],
    desc: 'Reviews every PR like a senior engineer — catches N+1 queries, logic errors, missing tests, and bad naming.',
    status: 'Reviewing PR #54',
    statusColor: 'text-yellow-400',
  },
  {
    name: 'Petra',
    role: 'Product Manager',
    icon: BrainCircuit,
    color: 'from-violet-600 to-indigo-700',
    glow: 'rgba(139,92,246,0.2)',
    skills: ['Task breakdown · Sizing', 'Requirements clarification', 'Priority · Acceptance criteria'],
    desc: 'Translates vague requirements into executable subtasks, identifies missing info, and routes work to the right agents.',
    status: 'Breaking down TASK-251',
    statusColor: 'text-violet-400',
  },
  {
    name: 'Aria',
    role: 'Supervisor',
    icon: GitBranch,
    color: 'from-slate-600 to-slate-800',
    glow: 'rgba(100,116,139,0.2)',
    skills: ['Multi-agent orchestration', 'Parallel coordination', 'Conflict resolution'],
    desc: 'The invisible orchestrator — routes tasks, manages parallel agents, handles conflicts, and enforces approval gates.',
    status: 'Coordinating 4 agents',
    statusColor: 'text-slate-400',
  },
]

export default function AgentRoster() {
  return (
    <section id="agents" className="py-28 max-w-7xl mx-auto px-6">
      <div className="text-center mb-16">
        <div className="inline-block bg-[#1C1C28] border border-[#2A2A38] rounded-full px-4 py-1.5 text-xs text-purple-400 font-medium mb-4">
          The AI Workforce
        </div>
        <h2 className="text-4xl md:text-5xl font-black text-white tracking-tight">
          Meet your AI team
        </h2>
        <p className="text-slate-400 mt-4 max-w-xl mx-auto text-lg">
          Eight specialized agents that cover every role in a software engineering team — from PM to DevOps.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {agents.map((agent) => {
          const Icon = agent.icon
          return (
            <div
              key={agent.name}
              className="relative bg-[#0F0F14] border border-[#1C1C24] rounded-2xl p-5 card-hover cursor-default"
              style={{ '--glow': agent.glow }}
            >
              {/* Avatar */}
              <div className={`w-11 h-11 rounded-xl bg-gradient-to-br ${agent.color} flex items-center justify-center mb-4`}
                style={{ boxShadow: `0 0 20px ${agent.glow}` }}>
                <Icon size={20} className="text-white" />
              </div>

              {/* Name + role */}
              <div className="flex items-baseline gap-2 mb-1">
                <span className="text-white font-bold text-base">{agent.name}</span>
                <span className="text-xs text-slate-500">(AI)</span>
              </div>
              <div className="text-sm font-medium text-slate-300 mb-3">{agent.role}</div>

              {/* Description */}
              <p className="text-xs text-slate-500 leading-relaxed mb-4">{agent.desc}</p>

              {/* Skills */}
              <div className="space-y-1 mb-4">
                {agent.skills.map(s => (
                  <div key={s} className="text-xs text-slate-600 font-mono">{s}</div>
                ))}
              </div>

              {/* Live status */}
              <div className={`text-xs font-medium ${agent.statusColor} flex items-center gap-1.5`}>
                <span className={`w-1.5 h-1.5 rounded-full ${agent.statusColor.replace('text-', 'bg-')} ${agent.statusColor !== 'text-slate-500' ? 'animate-pulse' : ''}`} />
                {agent.status}
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}
