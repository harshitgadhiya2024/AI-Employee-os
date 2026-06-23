import { Zap, GitBranch, AtSign } from 'lucide-react'

const links = {
  Product: ['Features', 'Agents', 'Pricing', 'Changelog', 'Roadmap'],
  Integrations: ['GitHub', 'Slack', 'Jira', 'Linear', 'Custom MCP'],
  Company: ['About', 'Blog', 'Careers', 'Press', 'Contact'],
  Legal: ['Privacy Policy', 'Terms of Service', 'Security', 'SOC 2'],
}

export default function Footer() {
  return (
    <footer className="border-t border-[#1C1C24] pt-16 pb-10 px-6">
      <div className="max-w-7xl mx-auto">
        <div className="grid grid-cols-2 md:grid-cols-6 gap-8 mb-12">
          {/* Brand */}
          <div className="col-span-2">
            <a href="#" className="flex items-center gap-2 mb-4">
              <div className="w-8 h-8 rounded-lg bg-purple-600 flex items-center justify-center">
                <Zap size={16} className="text-white" fill="white" />
              </div>
              <span className="font-bold text-white text-lg tracking-tight">
                AI Employee<span className="text-gradient"> OS</span>
              </span>
            </a>
            <p className="text-slate-500 text-sm leading-relaxed max-w-xs">
              The operating system for AI workforces. Replace headcount with agents that work 24/7.
            </p>
            <div className="flex items-center gap-3 mt-5">
              <a href="#" className="w-8 h-8 rounded-lg bg-[#1C1C28] border border-[#2A2A38] flex items-center justify-center text-slate-500 hover:text-white transition-colors">
                <GitBranch size={15} />
              </a>
              <a href="#" className="w-8 h-8 rounded-lg bg-[#1C1C28] border border-[#2A2A38] flex items-center justify-center text-slate-500 hover:text-white transition-colors">
                <AtSign size={15} />
              </a>
            </div>
          </div>

          {/* Links */}
          {Object.entries(links).map(([group, items]) => (
            <div key={group}>
              <div className="text-white font-semibold text-sm mb-4">{group}</div>
              <ul className="space-y-2.5">
                {items.map(item => (
                  <li key={item}>
                    <a href="#" className="text-slate-500 hover:text-slate-300 text-sm transition-colors">
                      {item}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="border-t border-[#1C1C24] pt-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-slate-600 text-xs">
            © 2026 AI Employee OS. All rights reserved.
          </p>
          <div className="flex items-center gap-1.5 text-xs text-slate-600">
            <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
            All systems operational
          </div>
        </div>
      </div>
    </footer>
  )
}
