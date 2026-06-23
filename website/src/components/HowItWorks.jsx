import { ClipboardList, Bot, GitPullRequest, MessageSquare } from 'lucide-react'

const steps = [
  {
    number: '01',
    icon: ClipboardList,
    title: 'Manager assigns a task',
    desc: 'Create a task in the dashboard or sync from Jira/Linear. The PM Agent reads it, asks targeted clarifying questions, and breaks it into subtasks assigned to the right agents.',
    code: `// Manager creates task
{
  title: "Add Stripe payment integration",
  priority: "high",
  agents: ["backend", "frontend", "qa", "security"]
}`,
    color: 'text-purple-400',
    border: 'border-purple-600/30',
  },
  {
    number: '02',
    icon: Bot,
    title: 'Agents work autonomously',
    desc: 'Each agent understands the codebase via RAG, creates a feature branch, writes code, installs dependencies, runs tests, and self-heals from errors — all in an isolated sandbox.',
    code: `// Ben (Backend Agent) at work
git checkout -b feature/task-247-stripe
→ Writing routes/payments.py
→ Writing tests/test_payments.py
→ Error: missing package
→ pip install stripe==7.10.0 ✓
→ pytest: 14/14 passed ✓`,
    color: 'text-cyan-400',
    border: 'border-cyan-600/30',
  },
  {
    number: '03',
    icon: GitPullRequest,
    title: 'Code ships to GitHub',
    desc: 'Security Agent scans every file. Code Reviewer Agent approves. Then a detailed PR is created with full context — changes, test coverage, decisions made, and security results.',
    code: `PR #54: TASK-247 Stripe Integration
━━━━━━━━━━━━━━━━━━━━━━━━━━
✅ Security scan: passed
✅ Tests: 94% coverage
✅ Code review: approved
✅ Secrets: none detected`,
    color: 'text-green-400',
    border: 'border-green-600/30',
  },
  {
    number: '04',
    icon: MessageSquare,
    title: 'Auto follow-up on comments',
    desc: 'When reviewers leave comments on the PR, agents read them, implement the requested changes, push updates, and reply to the comment thread — closing the loop without manager involvement.',
    code: `// Reviewer: "Add retry logic"
→ Agent reads comment
→ Implements exponential backoff
→ Pushes fix to branch
→ Replies: "Done in commit a3f9b2"`,
    color: 'text-orange-400',
    border: 'border-orange-600/30',
  },
]

export default function HowItWorks() {
  return (
    <section id="how-it-works" className="py-28 max-w-7xl mx-auto px-6">
      <div className="text-center mb-16">
        <div className="inline-block bg-[#1C1C28] border border-[#2A2A38] rounded-full px-4 py-1.5 text-xs text-purple-400 font-medium mb-4">
          The Workflow
        </div>
        <h2 className="text-4xl md:text-5xl font-black text-white tracking-tight">
          How it works
        </h2>
        <p className="text-slate-400 mt-4 max-w-xl mx-auto text-lg">
          From task creation to merged PR — a complete autonomous workflow that mirrors how real engineering teams operate.
        </p>
      </div>

      <div className="space-y-6">
        {steps.map((step, i) => {
          const Icon = step.icon
          return (
            <div
              key={i}
              className={`relative bg-[#0F0F14] border ${step.border} rounded-2xl p-6 md:p-8 grid md:grid-cols-2 gap-8 items-center card-hover`}
            >
              {/* Left */}
              <div>
                <div className="flex items-center gap-3 mb-4">
                  <span className={`text-xs font-mono font-bold ${step.color} opacity-60`}>{step.number}</span>
                  <div className={`w-9 h-9 rounded-xl bg-[#1C1C28] border ${step.border} flex items-center justify-center`}>
                    <Icon size={18} className={step.color} />
                  </div>
                </div>
                <h3 className="text-xl font-bold text-white mb-3">{step.title}</h3>
                <p className="text-slate-400 leading-relaxed text-sm">{step.desc}</p>
              </div>

              {/* Right: code block */}
              <div className={`bg-[#0A0A0F] border ${step.border} rounded-xl p-4 font-mono text-xs leading-relaxed text-slate-400 whitespace-pre overflow-x-auto`}>
                {step.code}
              </div>

              {/* Connector line (not on last) */}
              {i < steps.length - 1 && (
                <div className="absolute -bottom-4 left-10 w-px h-4 bg-gradient-to-b from-[#2A2A38] to-transparent hidden md:block" />
              )}
            </div>
          )
        })}
      </div>
    </section>
  )
}
