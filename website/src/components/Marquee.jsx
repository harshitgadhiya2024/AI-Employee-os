const companies = [
  'Stripe', 'Vercel', 'Linear', 'Notion', 'Figma',
  'Shopify', 'Airbnb', 'Dropbox', 'Atlassian', 'Twilio',
  'Stripe', 'Vercel', 'Linear', 'Notion', 'Figma',
  'Shopify', 'Airbnb', 'Dropbox', 'Atlassian', 'Twilio',
]

export default function Marquee() {
  return (
    <section className="py-14 border-y border-[#1C1C24] overflow-hidden">
      <p className="text-center text-xs text-slate-600 uppercase tracking-widest mb-6">
        Trusted by engineering teams at
      </p>
      <div className="relative overflow-hidden">
        <div className="absolute left-0 top-0 bottom-0 w-32 z-10 bg-gradient-to-r from-[#08080C] to-transparent" />
        <div className="absolute right-0 top-0 bottom-0 w-32 z-10 bg-gradient-to-l from-[#08080C] to-transparent" />
        <div className="marquee-inner">
          {companies.map((name, i) => (
            <div
              key={i}
              className="flex items-center px-10 text-slate-600 hover:text-slate-400 transition-colors font-semibold text-sm tracking-wide whitespace-nowrap"
            >
              {name}
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
