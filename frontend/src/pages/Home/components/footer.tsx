import {
  Wallet,
} from "lucide-react";

export function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer
      id="contact"
      className="bg-slate-950 text-slate-300 border-t border-slate-800"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid md:grid-cols-3 gap-12 mb-12">
          {/* Company Info */}
          <div className="space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="relative bg-slate-950 p-2 rounded-full ring-2 ring-fund-yellow ring-offset-2 ring-offset-slate-900">
                <Wallet className="w-5 h-5 text-fund-yellow" />
              </div>
              <span className="text-xl font-extrabold tracking-tight text-white">
                Fund<span className="text-fund-yellow">ME</span>
              </span>
            </div>
            <p className="text-slate-400 text-sm leading-relaxed">
              Empowering creators and entrepreneurs to turn their dreams into
              reality through transparent, trust-based crowdfunding.
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="text-white font-semibold text-base mb-4 tracking-wide">
              Quick Links
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <a href="#about" className="hover:text-fund-yellow transition-colors">About FundME</a>
              </li>
              <li>
                <a
                  href="#campaigns"
                  className="hover:text-fund-yellow transition-colors"
                >
                  Browse Campaigns
                </a>
              </li>
              <li>
                <a href="#home" className="hover:text-fund-yellow transition-colors">
                  How It Works
                </a>
              </li>
            </ul>
          </div>

          {/* Support */}
          <div>
            <h3 className="text-white font-semibold text-base mb-4 tracking-wide">
              Account
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <a href="/signup" className="hover:text-fund-yellow transition-colors">Create an account</a>
              </li>
              <li>
                <a href="/login" className="hover:text-fund-yellow transition-colors">Log in</a>
              </li>
              <li>
                <a href="/feed" className="hover:text-fund-yellow transition-colors">Community feed</a>
              </li>
              <li>
                <a href="#campaigns" className="hover:text-fund-yellow transition-colors">Active campaigns</a>
              </li>
              <li>
                <a href="#home" className="hover:text-fund-yellow transition-colors">How it works</a>
              </li>
            </ul>
          </div>

          {/* Platform */}
          <div>
            <h3 className="text-white font-semibold text-base mb-4 tracking-wide">
              Platform
            </h3>
            <ul className="space-y-3 text-sm">
              <li className="text-slate-400">Campaign creation</li>
              <li className="text-slate-400">Creator profiles</li>
              <li className="text-slate-400">Community updates</li>
              <li className="text-slate-400">Secure Stripe payments</li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="pt-8 border-t border-slate-800">
          <div className="flex flex-col md:flex-row justify-between items-center gap-4">
            <p className="text-slate-400 text-sm">
              © {currentYear} FundME. All rights reserved.
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
