import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, ShieldCheck, Camera, Upload, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase';
import { UserProfile } from '../types';

interface VerificationModalProps {
  user?: any;
  profile?: UserProfile;
  userProfile?: UserProfile;
  onClose: () => void;
}

async function compressImageFile(file: File, maxDim = 960, quality = 0.78): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(reader.result as string);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = () => reject(new Error('Invalid image file'));
      img.src = reader.result as string;
    };
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.readAsDataURL(file);
  });
}

export function VerificationModal({ user, profile, userProfile, onClose }: VerificationModalProps) {
  const activeProfile = profile || userProfile;
  const uid = activeProfile?.uid || user?.uid || 'guest';

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [reason, setReason] = useState('');
  const [schoolIdUrl, setSchoolIdUrl] = useState('');
  const [cameraOpen, setCameraOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraOpen(false);
  };

  const handleClose = () => {
    stopCamera();
    onClose();
  };

  const startCamera = async () => {
    setError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
      streamRef.current = stream;
      setCameraOpen(true);
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      });
    } catch {
      setError('Camera unavailable or permission denied. Please upload a photo instead.');
    }
  };

  const capturePhoto = () => {
    if (!videoRef.current) return;
    const video = videoRef.current;
    const canvas = document.createElement('canvas');
    const maxDim = 960;
    const scale = Math.min(1, maxDim / Math.max(video.videoWidth || 640, video.videoHeight || 480));
    canvas.width = Math.round((video.videoWidth || 640) * scale);
    canvas.height = Math.round((video.videoHeight || 480) * scale);
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      setSchoolIdUrl(canvas.toDataURL('image/jpeg', 0.8));
    }
    stopCamera();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    try {
      const compressed = await compressImageFile(file);
      setSchoolIdUrl(compressed);
    } catch {
      setError('Could not process that image file.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!firstName.trim() || !lastName.trim()) {
      setError('Please enter your first and last name.');
      return;
    }
    if (!schoolIdUrl) {
      setError('Please upload or capture a verification image.');
      return;
    }
    if (uid === 'guest') {
      setError('Please sign in with an account before submitting verification.');
      return;
    }

    setSubmitting(true);
    try {
      await addDoc(collection(db, 'verification_requests'), {
        userId: uid,
        gamertag: activeProfile?.gamertag || 'Player',
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        schoolIdUrl,
        reason: reason.trim() || 'Requesting verified badge',
        status: 'pending',
        votes: {},
        createdAt: Date.now(),
        timestamp: serverTimestamp(),
      });
      setSubmitted(true);
    } catch (err: any) {
      setError(err?.message || 'Failed to submit verification request.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[900] bg-black/75 backdrop-blur-md flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.94, y: 16 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.94, y: 16 }}
          className="w-full max-w-lg bg-[#18181b] border border-white/10 rounded-2xl shadow-2xl overflow-hidden text-white"
        >
          <div className="flex items-center justify-between px-6 py-4 border-b border-white/10 bg-zinc-900/70">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#0078D4]/20 border border-[#0078D4]/40 flex items-center justify-center text-[#38bdf8]">
                <ShieldCheck size={20} />
              </div>
              <div>
                <h2 className="text-base font-bold">Account Verification</h2>
                <p className="text-xs text-zinc-400">Request a verified badge on your profile</p>
              </div>
            </div>
            <button
              onClick={handleClose}
              className="p-2 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X size={18} />
            </button>
          </div>

          {submitted ? (
            <div className="p-8 text-center flex flex-col items-center gap-3">
              <div className="w-14 h-14 rounded-full bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
                <CheckCircle2 size={30} />
              </div>
              <h3 className="text-lg font-bold">Request Submitted</h3>
              <p className="text-sm text-zinc-400 max-w-sm">
                Staff will review your verification request shortly. You will receive a notification once reviewed.
              </p>
              <button
                onClick={handleClose}
                className="mt-3 px-6 py-2 rounded-xl bg-[#0078D4] hover:bg-blue-500 font-semibold text-sm transition-colors cursor-pointer"
              >
                Done
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto custom-scrollbar">
              {error && (
                <div className="flex items-center gap-2 p-3 rounded-xl bg-red-500/15 border border-red-500/30 text-red-300 text-xs">
                  <AlertCircle size={16} className="shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-zinc-400 mb-1">First Name</label>
                  <input
                    type="text"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    placeholder="Alex"
                    className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-white/10 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-[#0078D4]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-400 mb-1">Last Name</label>
                  <input
                    type="text"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    placeholder="Morgan"
                    className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-white/10 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-[#0078D4]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1">Verification Photo</label>
                {cameraOpen ? (
                  <div className="space-y-2">
                    <video ref={videoRef} autoPlay playsInline muted className="w-full h-48 object-cover rounded-xl bg-black border border-white/10" />
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={capturePhoto}
                        className="flex-1 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold cursor-pointer"
                      >
                        Capture Photo
                      </button>
                      <button
                        type="button"
                        onClick={stopCamera}
                        className="px-4 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs font-semibold cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : schoolIdUrl ? (
                  <div className="relative rounded-xl overflow-hidden border border-white/10 bg-black">
                    <img src={schoolIdUrl} alt="Verification preview" className="w-full max-h-48 object-contain" />
                    <button
                      type="button"
                      onClick={() => setSchoolIdUrl('')}
                      className="absolute top-2 right-2 px-2.5 py-1 rounded-lg bg-black/75 hover:bg-red-600 text-xs text-white transition-colors cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-dashed border-white/20 text-xs font-medium text-zinc-300 transition-colors cursor-pointer"
                    >
                      <Upload size={16} /> Upload Image
                    </button>
                    <button
                      type="button"
                      onClick={startCamera}
                      className="flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-dashed border-white/20 text-xs font-medium text-zinc-300 transition-colors cursor-pointer"
                    >
                      <Camera size={16} /> Use Camera
                    </button>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleFileChange}
                      className="hidden"
                    />
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1">Note / Reason (optional)</label>
                <textarea
                  rows={2}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Why would you like to be verified?"
                  className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-white/10 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-[#0078D4] resize-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={handleClose}
                  className="px-4 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-sm font-medium text-zinc-200 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 rounded-xl bg-[#0078D4] hover:bg-blue-500 disabled:opacity-50 text-sm font-semibold text-white flex items-center gap-2 transition-colors cursor-pointer"
                >
                  {submitting && <Loader2 size={15} className="animate-spin" />}
                  Submit Request
                </button>
              </div>
            </form>
          )}
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
export default VerificationModal;
