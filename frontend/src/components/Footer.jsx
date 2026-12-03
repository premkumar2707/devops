import React from 'react';
import { Link } from 'react-router-dom';
import { BrainCircuit } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="bg-[#080D1B] border-t border-white/10 pt-14 pb-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10 pb-10 border-b border-white/10">
          <div className="md:col-span-2 space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#3B82F6] to-[#8B5CF6] flex items-center justify-center">
                <BrainCircuit className="w-5 h-5 text-white" />
              </div>
              <span className="text-lg font-extrabold text-white">
                EXAMNEXUS <span className="text-[#22D3EE]">AI</span>
              </span>
            </div>
            <p className="text-sm text-[#94A3B8] max-w-md leading-relaxed">
              Enterprise-grade AI-powered examination, assessment intelligence, and adaptive learning
              ecosystem built with React, Node.js, MySQL/Prisma, and Python FastAPI.
            </p>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-white mb-3">Platform</h4>
            <ul className="space-y-2 text-sm text-[#94A3B8]">
              <li><a href="#ai-intelligence" className="hover:text-[#22D3EE] transition-colors">AI Intelligence</a></li>
              <li><a href="#exam-engine" className="hover:text-[#22D3EE] transition-colors">Exam Engine</a></li>
              <li><a href="#recovery-workflow" className="hover:text-[#22D3EE] transition-colors">Learning Recovery</a></li>
              <li><a href="#architecture" className="hover:text-[#22D3EE] transition-colors">System Architecture</a></li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-white mb-3">Portals</h4>
            <ul className="space-y-2 text-sm text-[#94A3B8]">
              <li><Link to="/login" className="hover:text-[#22D3EE] transition-colors">Student Portal</Link></li>
              <li><Link to="/login" className="hover:text-[#22D3EE] transition-colors">Faculty Studio</Link></li>
              <li><Link to="/login" className="hover:text-[#22D3EE] transition-colors">Admin Governance</Link></li>
              <li><a href="#faq" className="hover:text-[#22D3EE] transition-colors">FAQ</a></li>
            </ul>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#94A3B8]">
          <p>© {new Date().getFullYear()} EXAMNEXUS AI. All rights reserved.</p>
          <p>Continuous Cycle: Examination → Diagnosis → Recovery → Reassessment → Improvement</p>
        </div>
      </div>
    </footer>
  );
}
