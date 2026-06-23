import Navbar from './components/Navbar'
import Hero from './components/Hero'
import Marquee from './components/Marquee'
import AgentRoster from './components/AgentRoster'
import HowItWorks from './components/HowItWorks'
import Features from './components/Features'
import Comparison from './components/Comparison'
import Testimonials from './components/Testimonials'
import Pricing from './components/Pricing'
import CTA from './components/CTA'
import Footer from './components/Footer'

export default function App() {
  return (
    <div className="min-h-screen bg-[#08080C] text-slate-100">
      <Navbar />
      <Hero />
      <Marquee />
      <AgentRoster />
      <HowItWorks />
      <Features />
      <Comparison />
      <Testimonials />
      <Pricing />
      <CTA />
      <Footer />
    </div>
  )
}
