import { useState, useEffect } from 'react'
import { Menu, X, Zap } from 'lucide-react'

const links = [
  { label: 'Features', href: '#features' },
  { label: 'Agents', href: '#agents' },
  { label: 'How it works', href: '#how-it-works' },
  { label: 'Pricing', href: '#pricing' },
  { label: 'Compare', href: '#compare' },
]

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    window.addEventListener('scroll', onScroll)
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <nav
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        scrolled
          ? 'bg-[#08080C]/90 backdrop-blur-xl border-b border-[#1C1C24]'
          : 'bg-transparent'
      }`}
    >
      <div className="max-w-7xl mx-auto px-6 flex items-center justify-between h-16">
        {/* Logo */}
        <a href="#" className="flex items-center gap-2 group">
          <div className="w-8 h-8 rounded-lg bg-purple-600 flex items-center justify-center glow-purple group-hover:scale-105 transition-transform">
            <Zap size={16} className="text-white" fill="white" />
          </div>
          <span className="font-bold text-white text-lg tracking-tight">
            AI Employee<span className="text-gradient"> OS</span>
          </span>
        </a>

        {/* Desktop links */}
        <div className="hidden md:flex items-center gap-8">
          {links.map(l => (
            <a
              key={l.label}
              href={l.href}
              className="text-sm text-slate-400 hover:text-white transition-colors duration-200"
            >
              {l.label}
            </a>
          ))}
        </div>

        {/* CTA */}
        <div className="hidden md:flex items-center gap-3">
          <a
            href="#pricing"
            className="text-sm text-slate-400 hover:text-white transition-colors px-4 py-2"
          >
            Sign in
          </a>
          <a
            href="#pricing"
            className="text-sm font-semibold bg-purple-600 hover:bg-purple-500 text-white px-5 py-2 rounded-lg transition-colors duration-200"
          >
            Get started free
          </a>
        </div>

        {/* Mobile hamburger */}
        <button
          className="md:hidden text-slate-400 hover:text-white"
          onClick={() => setOpen(!open)}
        >
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      {/* Mobile menu */}
      {open && (
        <div className="md:hidden bg-[#0F0F14] border-t border-[#1C1C24] px-6 py-6 flex flex-col gap-4">
          {links.map(l => (
            <a
              key={l.label}
              href={l.href}
              onClick={() => setOpen(false)}
              className="text-slate-300 hover:text-white transition-colors py-1"
            >
              {l.label}
            </a>
          ))}
          <a
            href="#pricing"
            className="mt-2 text-center font-semibold bg-purple-600 hover:bg-purple-500 text-white px-5 py-3 rounded-lg transition-colors"
          >
            Get started free
          </a>
        </div>
      )}
    </nav>
  )
}
