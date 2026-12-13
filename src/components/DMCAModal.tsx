import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Shield, Mail, CheckCircle2 } from 'lucide-react';

export function DMCAModal() {
  const [isOpen, setIsOpen] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);

  useEffect(() => {
    const handleOpen = () => setIsOpen(true);
    window.addEventListener('open-dmca', handleOpen);
    return () => window.removeEventListener('open-dmca', handleOpen);
  }, []);

  const handleCopyEmail = () => {
    navigator.clipboard?.writeText('darden.networkproxys@gmail.com').catch(() => {});
    setCopiedEmail(true);
    setTimeout(() => setCopiedEmail(false), 1800);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => setIsOpen(false)}
          className="fixed inset-0 z-[9999] bg-black/80 flex items-center justify-center p-4 backdrop-blur-sm"
        >
          <motion.div
            initial={{ scale: 0.92, y: 18 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.92, y: 18 }}
            onClick={(e) => e.stopPropagation()}
            className="bg-[#141417] border border-white/10 rounded-2xl p-6 sm:p-8 max-w-2xl w-full shadow-2xl relative max-h-[90vh] flex flex-col text-white"
          >
            <button
              onClick={() => setIsOpen(false)}
              className="absolute top-4 right-4 p-2 text-zinc-400 hover:text-white hover:bg-white/10 rounded-full transition-colors cursor-pointer"
            >
              <X size={20} />
            </button>

            <div className="flex items-center gap-3 mb-5">
              <div className="w-10 h-10 rounded-xl bg-amber-400/15 border border-amber-400/35 flex items-center justify-center text-amber-300">
                <Shield size={20} />
              </div>
              <div>
                <h2 className="text-xl sm:text-2xl font-black text-white">DMCA &amp; Copyright Policy</h2>
                <p className="text-xs text-zinc-400">Digital Millennium Copyright Act Notice</p>
              </div>
            </div>

            <div className="overflow-y-auto custom-scrollbar pr-2 text-zinc-300 space-y-4 text-sm leading-relaxed">
              <p>
                We respect the intellectual property rights of developers, publishers, and creators. If you believe that any copyrighted content hosted or embedded within this site infringes your rights, please notify our designated agent in writing and we will respond expeditiously to remove or disable access to the material.
              </p>

              <div className="bg-[#18181b] p-4 rounded-xl border border-emerald-500/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 font-mono text-xs sm:text-sm text-emerald-400">
                  <Mail size={16} className="shrink-0" />
                  <span>darden.networkproxys@gmail.com</span>
                </div>
                <button
                  onClick={handleCopyEmail}
                  className="px-3 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-300 text-xs font-bold flex items-center gap-1.5 cursor-pointer self-start sm:self-auto"
                >
                  {copiedEmail ? <CheckCircle2 size={13} /> : null}
                  {copiedEmail ? 'Copied Email' : 'Copy Email'}
                </button>
              </div>

              <p className="font-bold text-white pt-2">Required elements for a valid DMCA takedown notice:</p>

              <ul className="list-disc pl-6 space-y-2.5 text-zinc-300 text-xs sm:text-sm">
                <li>Your physical or electronic signature as the copyright owner or authorized representative.</li>
                <li>Identification of the copyrighted work claimed to have been infringed, or a representative list of works.</li>
                <li>Identification of the specific game, app, or asset claimed to be infringing, with sufficient information for us to locate it quickly.</li>
                <li>Your contact information (name, mailing address, telephone number, and email address).</li>
                <li>A statement that you have a good-faith belief that use of the material is not authorized by the copyright owner, its agent, or the law.</li>
                <li>A statement, under penalty of perjury, that the information in your notice is accurate and that you are authorized to act on behalf of the copyright owner.</li>
              </ul>
            </div>

            <div className="mt-6 pt-4 border-t border-white/10 flex justify-end shrink-0">
              <button
                onClick={() => setIsOpen(false)}
                className="px-5 py-2 rounded-xl bg-white hover:bg-zinc-200 text-black text-xs font-extrabold transition-colors cursor-pointer"
              >
                Close
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
export default DMCAModal;
