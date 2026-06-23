import { ArrowRight, Zap } from 'lucide-react'

export default function CTA() {
  return (
    <section className="py-28 px-6">
      <div className="max-w-4xl mx-auto relative">
        {/* Background glow */}
        <div className="absolute inset-0 bg-purple-600/10 rounded-3xl blur-2xl" />

        <div className="relative bg-gradient-to-br from-[#0F0F1A] to-[#0F0F14] border border-purple-600/30 rounded-3xl p-12 text-center overflow-hidden">
          {/* Grid */}
          <div
            className="absolute inset-0 opacity-[0.04] rounded-3xl"
            style={{
              backgroundImage: 'linear-gradient(#7C3AED 1px, transparent 1px), linear-gradient(90deg, #7C3AED 1px, transparent 1px)',
              backgroundSize: '40px 40px',
            }}
          />

          <div className="relative">
            <div className="inline-flex items-center gap-2 bg-purple-600/20 border border-purple-600/30 rounded-full px-4 py-1.5 text-xs text-purple-300 font-medium mb-6">
              <Zap size={11} fill="currentColor" />
              Start in 5 minutes. No setup required.
            </div>

            <h2 className="text-4xl md:text-6xl font-black text-white tracking-tight mb-4">
              Your AI team is<br />
              <span className="text-gradient">ready to hire</span>
            </h2>

            <p className="text-slate-400 text-lg max-w-xl mx-auto mb-10">
              Connect your GitHub repo, describe your first task, and watch your AI backend engineer start coding in under 2 minutes.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <a
                href="#pricing"
                className="flex items-center gap-2 bg-purple-600 hover:bg-purple-500 text-white font-bold px-8 py-4 rounded-xl transition-all duration-200 glow-purple hover:scale-105 text-base"
              >
                Hire your first AI employee <ArrowRight size={18} />
              </a>
              <a
                href="#how-it-works"
                className="flex items-center gap-2 text-slate-400 hover:text-white transition-colors font-medium text-base"
              >
                See a live demo →
              </a>
            </div>

            <p className="text-slate-600 text-xs mt-6">
              14-day free trial · No credit card · Cancel any time
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}
