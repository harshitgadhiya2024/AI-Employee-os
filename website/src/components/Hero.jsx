import { ArrowRight, GitBranch, MessageSquare, GitPullRequest, CheckCircle, Clock, Zap } from 'lucide-react'
import { useState, useEffect } from 'react'

const roles = ['Backend Engineer', 'Frontend Engineer', 'QA Engineer', 'DevOps Engineer', 'Security Engineer', 'Code Reviewer']

const liveActivity = [
  { agent: 'Ben', role: 'Backend', action: 'Writing auth middleware...', file: 'middleware/auth.py', color: 'bg-purple-500' },
  { agent: 'Quinn', role: 'QA', action: 'Running 18 test cases...', file: 'tests/test_auth.py', color: 'bg-cyan-500' },
  { agent: 'Sam', role: 'Security', action: 'Scanning for secrets...', file: 'routes/payments.py', color: 'bg-green-500' },
  { agent: 'Faye', role: 'Frontend', action: 'Building login UI...', file: 'components/LoginForm.tsx', color: 'bg-orange-500' },
]

export default function Hero() {
  const [roleIndex, setRoleIndex] = useState(0)
  const [displayed, setDisplayed] = useState('')
  const [typing, setTyping] = useState(true)

  useEffect(() => {
    const current = roles[roleIndex]
    if (typing) {
      if (displayed.length < current.length) {
        const t = setTimeout(() => setDisplayed(current.slice(0, displayed.length + 1)), 60)
        return () => clearTimeout(t)
      } else {
        const t = setTimeout(() => setTyping(false), 1800)
        return () => clearTimeout(t)
      }
    } else {
      if (displayed.length > 0) {
        const t = setTimeout(() => setDisplayed(displayed.slice(0, -1)), 30)
        return () => clearTimeout(t)
      } else {
        setRoleIndex((roleIndex + 1) % roles.length)
        setTyping(true)
      }
    }
  }, [displayed, typing, roleIndex])

  return (
    <section className="relative min-h-screen flex flex-col items-center justify-center pt-16 overflow-hidden">
      {/* Background glows */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[500px] bg-purple-600/10 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute top-1/2 left-1/4 w-[300px] h-[300px] bg-cyan-500/6 rounded-full blur-[100px] pointer-events-none" />

      {/* Grid pattern */}
      <div
        className="absolute inset-0 opacity-[0.03]"
        style={{
          backgroundImage: 'linear-gradient(#7C3AED 1px, transparent 1px), linear-gradient(90deg, #7C3AED 1px, transparent 1px)',
          backgroundSize: '60px 60px',
        }}
      />

      <div className="relative max-w-7xl mx-auto px-6 text-center">
        {/* Badge */}
        <div className="inline-flex items-center gap-2 bg-[#1C1C28] border border-[#2A2A38] rounded-full px-4 py-1.5 mb-8 text-xs font-medium text-slate-300">
          <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
          47 AI Employees working right now
          <ArrowRight size={12} className="text-purple-400" />
        </div>

        {/* Headline */}
        <h1 className="text-5xl md:text-7xl font-black text-white leading-none tracking-tight mb-4">
          Your AI{' '}
          <span className="text-gradient">
            {displayed}
            <span className="typing-cursor" />
          </span>
          <br />
          <span className="text-slate-400 font-light">works 24/7. Ships real code.</span>
        </h1>

        <p className="text-lg md:text-xl text-slate-400 max-w-2xl mx-auto mt-6 leading-relaxed">
          AI Employee OS gives your company a full AI workforce — Backend, Frontend, QA, DevOps, Security, and PM agents that collaborate, write production code, and push to GitHub like real employees.
        </p>

        {/* CTA buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mt-10">
          <a
            href="#pricing"
            className="flex items-center gap-2 bg-purple-600 hover:bg-purple-500 text-white font-semibold px-7 py-3.5 rounded-xl transition-all duration-200 glow-purple hover:scale-105"
          >
            Start for free <ArrowRight size={16} />
          </a>
          <a
            href="#how-it-works"
            className="flex items-center gap-2 bg-[#1C1C28] hover:bg-[#22222F] border border-[#2A2A38] text-white font-semibold px-7 py-3.5 rounded-xl transition-all duration-200"
          >
            See how it works
          </a>
        </div>

        {/* Logos */}
        <div className="flex items-center justify-center gap-6 mt-10">
          <span className="text-xs text-slate-600 uppercase tracking-widest">Integrates with</span>
          {[
            { icon: <GitBranch size={18} />, label: 'GitHub' },
            { icon: <MessageSquare size={18} />, label: 'Slack' },
            { icon: <GitPullRequest size={18} />, label: 'Jira' },
          ].map(item => (
            <div key={item.label} className="flex items-center gap-1.5 text-slate-500 hover:text-slate-300 transition-colors">
              {item.icon}
              <span className="text-sm">{item.label}</span>
            </div>
          ))}
        </div>

        {/* Live activity card */}
        <div className="mt-16 max-w-2xl mx-auto bg-[#0F0F14] border border-[#1C1C24] rounded-2xl overflow-hidden text-left shadow-2xl">
          {/* Terminal header */}
          <div className="flex items-center gap-2 px-4 py-3 bg-[#1C1C24] border-b border-[#2A2A38]">
            <div className="w-3 h-3 rounded-full bg-red-500/70" />
            <div className="w-3 h-3 rounded-full bg-yellow-500/70" />
            <div className="w-3 h-3 rounded-full bg-green-500/70" />
            <span className="ml-2 text-xs text-slate-500 font-mono">ai-employee-os — live activity</span>
          </div>

          <div className="p-5 space-y-3">
            {liveActivity.map((item, i) => (
              <div
                key={i}
                className="flex items-start gap-3 animate-fade-in"
                style={{ animationDelay: `${i * 0.15}s`, opacity: 0, animation: `fadeIn 0.5s ease-out ${i * 0.2}s forwards` }}
              >
                <div className={`mt-0.5 w-6 h-6 rounded-full ${item.color} flex items-center justify-center text-white text-xs font-bold flex-shrink-0`}>
                  {item.agent[0]}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-white">{item.agent}</span>
                    <span className="text-xs text-slate-500">({item.role})</span>
                    <span className="ml-auto flex items-center gap-1 text-xs text-green-400">
                      <Clock size={10} />
                      live
                    </span>
                  </div>
                  <div className="text-xs text-slate-400 mt-0.5">{item.action}</div>
                  <div className="text-xs text-slate-600 font-mono mt-0.5">{item.file}</div>
                </div>
              </div>
            ))}

            <div className="pt-3 border-t border-[#1C1C24] flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs text-green-400">
                <CheckCircle size={12} />
                <span>4 agents working in parallel on TASK-247</span>
              </div>
              <div className="flex items-center gap-1 text-xs text-slate-500">
                <Zap size={10} className="text-yellow-400" />
                Est. 18 min
              </div>
            </div>
          </div>
        </div>

        {/* Stats row */}
        <div className="mt-16 grid grid-cols-2 md:grid-cols-4 gap-6 max-w-3xl mx-auto">
          {[
            { value: '24/7', label: 'Always working' },
            { value: '8+', label: 'AI employee roles' },
            { value: '70%', label: 'Tasks completed autonomously' },
            { value: '10x', label: 'Faster than hiring' },
          ].map(s => (
            <div key={s.label} className="text-center">
              <div className="text-3xl font-black text-white">{s.value}</div>
              <div className="text-xs text-slate-500 mt-1">{s.label}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
