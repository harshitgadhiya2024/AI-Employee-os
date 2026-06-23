const testimonials = [
  {
    quote: 'Our QA bottleneck went from 3 days to 4 hours. Quinn (QA Agent) catches edge cases our human team used to miss. And it writes better Playwright tests than most engineers I\'ve hired.',
    name: 'Arjun Mehta',
    title: 'CTO, Fintech Startup',
    avatar: 'AM',
    color: 'bg-purple-600',
  },
  {
    quote: 'I was skeptical. But Ben shipped a full JWT authentication system — models, routes, tests, PR — in 22 minutes. That would have taken my backend engineer 2 days. We\'re not going back.',
    name: 'Sarah Chen',
    title: 'VP Engineering, Series B SaaS',
    avatar: 'SC',
    color: 'bg-cyan-600',
  },
  {
    quote: 'The PR follow-up is the killer feature. Reviewers leave comments, and the agent just... handles it. No manager ping, no context-switching, no delay. It closed 40 review cycles last month automatically.',
    name: 'Marcus Torres',
    title: 'Engineering Manager, Scale-up',
    avatar: 'MT',
    color: 'bg-orange-600',
  },
  {
    quote: 'Sam (Security Agent) caught a hardcoded Stripe key in a commit before it hit GitHub. That alone justified the subscription for the year. The pre-commit scanning is non-negotiable now.',
    name: 'Priya Nair',
    title: 'Head of Engineering, E-commerce',
    avatar: 'PN',
    color: 'bg-green-600',
  },
  {
    quote: 'We run an agency with 12 clients. Our AI team handles the routine feature work — CRUDs, UI components, test suites. Our senior devs now only touch architecture and client strategy.',
    name: 'Felix Wagner',
    title: 'Founder, Dev Agency',
    avatar: 'FW',
    color: 'bg-pink-600',
  },
  {
    quote: 'The memory system is underrated. After 2 months, the agents know our coding standards, our naming conventions, our preferred libraries. Every PR they create looks like it was written by a senior on our team.',
    name: 'Liu Yang',
    title: 'CTO, AI Startup',
    avatar: 'LY',
    color: 'bg-violet-600',
  },
]

export default function Testimonials() {
  return (
    <section className="py-28 max-w-7xl mx-auto px-6">
      <div className="text-center mb-16">
        <div className="inline-block bg-[#1C1C28] border border-[#2A2A38] rounded-full px-4 py-1.5 text-xs text-purple-400 font-medium mb-4">
          Customer Stories
        </div>
        <h2 className="text-4xl md:text-5xl font-black text-white tracking-tight">
          Engineering teams love it
        </h2>
        <p className="text-slate-400 mt-4 max-w-xl mx-auto text-lg">
          From startups to scale-ups — teams that ship faster, sleep better, and never run out of engineering capacity.
        </p>
      </div>

      <div className="columns-1 sm:columns-2 lg:columns-3 gap-5 space-y-5">
        {testimonials.map((t) => (
          <div
            key={t.name}
            className="break-inside-avoid bg-[#0F0F14] border border-[#1C1C24] rounded-2xl p-5 card-hover"
          >
            <p className="text-slate-300 text-sm leading-relaxed mb-4">"{t.quote}"</p>
            <div className="flex items-center gap-3">
              <div className={`w-9 h-9 rounded-full ${t.color} flex items-center justify-center text-white text-xs font-bold`}>
                {t.avatar}
              </div>
              <div>
                <div className="text-white font-semibold text-sm">{t.name}</div>
                <div className="text-slate-500 text-xs">{t.title}</div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}
