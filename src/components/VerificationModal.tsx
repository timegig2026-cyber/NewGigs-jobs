import React, { useState, useRef, useEffect } from 'react';
import {
  Camera,
  FileText,
  Upload,
  RefreshCw,
  Check,
  Clock,
  Sparkles,
  AlertCircle,
  X,
  ShieldCheck
} from 'lucide-react';
import { UserProfile } from '../types';

interface VerificationModalProps {
  user: UserProfile;
  onUpdateUser: (updatedUser: UserProfile) => void;
  onClose: () => void;
}

export default function VerificationModal({
  user,
  onUpdateUser,
  onClose
}: VerificationModalProps) {
  const [selfieDataUrl, setSelfieDataUrl] = useState<string>(
    user.hasFaceSelfie || user.avatar.startsWith('data:image') ? user.avatar : ''
  );
  const [isCameraActive, setIsCameraActive] = useState<boolean>(false);
  const [cameraError, setCameraError] = useState<string>('');
  const [idDocumentName, setIdDocumentName] = useState<string>(user.idDocumentName || '');
  const [idDocumentUrl, setIdDocumentUrl] = useState<string>(user.idDocumentUrl || '');
  const [acceptedTerms, setAcceptedTerms] = useState<boolean>(!!user.termsAccepted);
  const [formError, setFormError] = useState<string>('');
  const [showReviewSuccess, setShowReviewSuccess] = useState<boolean>(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  const startCamera = async () => {
    setCameraError('');
    setIsCameraActive(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'user',
          width: { ideal: 640 },
          height: { ideal: 640 }
        },
        audio: false
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
    } catch (err: any) {
      console.warn('Camera access denied or unavailable:', err);
      setCameraError('Camera access unavailable. You can upload a face photo from your device below.');
      setIsCameraActive(false);
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setIsCameraActive(false);
  };

  const captureSelfie = () => {
    if (!videoRef.current) return;
    const video = videoRef.current;
    const canvas = document.createElement('canvas');
    const size = 360;
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const vw = video.videoWidth || 480;
      const vh = video.videoHeight || 480;
      const minSide = Math.min(vw, vh);
      const sx = (vw - minSide) / 2;
      const sy = (vh - minSide) / 2;
      ctx.drawImage(video, sx, sy, minSide, minSide, 0, 0, size, size);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
      setSelfieDataUrl(dataUrl);
      stopCamera();
    }
  };

  const handleSelfieFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') return;
      const img = new Image();
      img.onload = () => {
        const size = 360;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const minSide = Math.min(img.width, img.height);
          const sx = (img.width - minSide) / 2;
          const sy = (img.height - minSide) / 2;
          ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
          setSelfieDataUrl(canvas.toDataURL('image/jpeg', 0.85));
        } else {
          setSelfieDataUrl(reader.result as string);
        }
        stopCamera();
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  };

  const handleIdFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIdDocumentName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') return;
      if (file.type.startsWith('image/')) {
        const img = new Image();
        img.onload = () => {
          const maxDim = 800;
          let { width, height } = img;
          if (width > height && width > maxDim) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else if (height > maxDim) {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(img, 0, 0, width, height);
            setIdDocumentUrl(canvas.toDataURL('image/jpeg', 0.72));
          } else {
            setIdDocumentUrl(reader.result as string);
          }
        };
        img.onerror = () => setIdDocumentUrl(reader.result as string);
        img.src = reader.result;
      } else {
        setIdDocumentUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!selfieDataUrl) {
      setFormError('Please capture your live face selfie to continue.');
      return;
    }
    if (!idDocumentName) {
      setFormError('Please upload a government-issued ID document.');
      return;
    }
    if (!acceptedTerms) {
      setFormError('Please accept the Terms & Conditions.');
      return;
    }

    const updatedUser: UserProfile = {
      ...user,
      avatar: selfieDataUrl,
      hasFaceSelfie: true,
      idDocumentName,
      idDocumentUrl,
      termsAccepted: true,
      verificationStatus: 'under_review',
      reviewHoursTotal: 25,
      reviewHoursRemaining: 25
    };

    onUpdateUser(updatedUser);
    setShowReviewSuccess(true);
  };

  return (
    <div className="fixed inset-0 z-[3200] bg-black/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
      <div className="bg-white rounded-3xl max-w-md w-full max-h-[92vh] overflow-y-auto shadow-2xl p-5 sm:p-7">
        {!showReviewSuccess ? (
          <div>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-blue-600" />
                <h3 className="text-lg font-bold text-gray-900">
                  Complete Verification
                </h3>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="p-1 text-gray-400 hover:text-gray-700 rounded-lg hover:bg-gray-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-gray-500 mb-4 leading-relaxed">
              Capture your live face selfie and upload an ID document to activate your face profile logo on the map and complete verification.
            </p>

            {formError && (
              <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Live Face Selfie */}
              <div className="border border-gray-200 rounded-2xl p-4 bg-gray-50/70">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold text-gray-900 flex items-center gap-1.5 uppercase tracking-wider">
                    <Camera className="w-4 h-4 text-blue-600" />
                    1. Live Face Selfie
                  </span>
                  {selfieDataUrl && (
                    <span className="text-[11px] font-bold text-emerald-600 flex items-center gap-1">
                      <Check className="w-3.5 h-3.5" /> Captured
                    </span>
                  )}
                </div>

                <p className="text-[11px] text-gray-500 mb-3">
                  This face selfie is used as your private profile logo (visible only to you at your exact location) and on your public Seeker posts.
                </p>

                {selfieDataUrl ? (
                  <div className="flex items-center gap-3 bg-white p-2.5 rounded-xl border border-gray-200">
                    <img
                      src={selfieDataUrl}
                      alt="Captured selfie"
                      className="w-16 h-16 rounded-full object-cover border-2 border-blue-500 shadow-sm"
                    />
                    <div className="flex-1">
                      <p className="text-xs font-bold text-gray-900">Live Face Selfie Ready</p>
                      <p className="text-[10px] text-gray-500">Will appear at your map coordinates</p>
                      <button
                        type="button"
                        onClick={() => {
                          setSelfieDataUrl('');
                          startCamera();
                        }}
                        className="mt-1 text-[11px] text-blue-600 font-semibold hover:underline flex items-center gap-1"
                      >
                        <RefreshCw className="w-3 h-3" />
                        Retake Selfie
                      </button>
                    </div>
                  </div>
                ) : isCameraActive ? (
                  <div className="relative bg-black rounded-2xl overflow-hidden aspect-square max-w-[220px] mx-auto flex items-center justify-center shadow-inner">
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      muted
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-4 rounded-full border-2 border-dashed border-white/70 pointer-events-none"></div>

                    <button
                      type="button"
                      onClick={captureSelfie}
                      className="absolute bottom-3 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-full text-xs font-bold shadow-lg transition-transform active:scale-90 flex items-center gap-1.5"
                    >
                      <Camera className="w-4 h-4" />
                      Take Photo
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <button
                      type="button"
                      onClick={startCamera}
                      className="w-full py-3 bg-[#242526] hover:bg-black text-white rounded-xl text-xs font-bold shadow-xs transition-all flex items-center justify-center gap-2"
                    >
                      <Camera className="w-4 h-4" />
                      Open Camera & Take Selfie
                    </button>

                    {cameraError && (
                      <p className="text-[11px] text-amber-700 bg-amber-50 p-2 rounded-lg">
                        {cameraError}
                      </p>
                    )}

                    <label className="block text-center cursor-pointer text-[11px] text-gray-500 hover:text-gray-800">
                      <span>Or upload face photo from device</span>
                      <input
                        type="file"
                        accept="image/*"
                        capture="user"
                        onChange={handleSelfieFileUpload}
                        className="hidden"
                      />
                    </label>
                  </div>
                )}
              </div>

              {/* ID Document Upload */}
              <div className="border border-gray-200 rounded-2xl p-4 bg-gray-50/70">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold text-gray-900 flex items-center gap-1.5 uppercase tracking-wider">
                    <FileText className="w-4 h-4 text-emerald-600" />
                    2. Upload ID Documents
                  </span>
                  {idDocumentName && (
                    <span className="text-[11px] font-bold text-emerald-600 flex items-center gap-1">
                      <Check className="w-3.5 h-3.5" /> Uploaded
                    </span>
                  )}
                </div>

                <p className="text-[11px] text-gray-500 mb-3">
                  Government ID, Driver's License, or Passport for identity review.
                </p>

                {idDocumentName ? (
                  <div className="flex items-center justify-between bg-white p-2.5 rounded-xl border border-gray-200">
                    <div className="flex items-center gap-2 min-w-0">
                      <FileText className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                      <span className="text-xs font-medium text-gray-800 truncate">{idDocumentName}</span>
                    </div>
                    <label className="text-[11px] font-semibold text-blue-600 hover:underline cursor-pointer ml-2">
                      Replace
                      <input
                        type="file"
                        accept="image/*,.pdf"
                        onChange={handleIdFileUpload}
                        className="hidden"
                      />
                    </label>
                  </div>
                ) : (
                  <label className="flex flex-col items-center justify-center p-4 border-2 border-dashed border-gray-300 rounded-xl bg-white hover:bg-gray-50 transition-colors cursor-pointer">
                    <Upload className="w-5 h-5 text-gray-400 mb-1" />
                    <span className="text-xs font-semibold text-gray-800">Click to upload ID Document</span>
                    <span className="text-[10px] text-gray-400">JPG, PNG, or PDF</span>
                    <input
                      type="file"
                      accept="image/*,.pdf"
                      onChange={handleIdFileUpload}
                      className="hidden"
                    />
                  </label>
                )}
              </div>

              {/* Terms and Conditions */}
              <div className="p-3 bg-white border border-gray-200 rounded-xl">
                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={acceptedTerms}
                    onChange={(e) => setAcceptedTerms(e.target.checked)}
                    className="mt-0.5 w-4 h-4 rounded text-blue-600 focus:ring-blue-500 border-gray-300"
                  />
                  <span className="text-xs text-gray-700 leading-tight">
                    I accept the <strong>Terms & Conditions</strong> and agree to identity verification review.
                  </span>
                </label>
              </div>

              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 py-3 text-xs font-semibold text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-xl transition-colors"
                >
                  Later
                </button>
                <button
                  type="submit"
                  className="flex-1 py-3 bg-[#242526] hover:bg-black text-white rounded-xl text-xs font-bold shadow-md transition-all active:scale-95"
                >
                  Submit Verification
                </button>
              </div>
            </form>
          </div>
        ) : (
          /* 25-Hour Circular Loading Review Screen */
          <div className="text-center py-2 animate-in zoom-in-95 duration-200">
            <div className="relative w-28 h-28 mx-auto mb-4 flex items-center justify-center">
              <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                <circle
                  cx="50"
                  cy="50"
                  r="42"
                  stroke="#f3f4f6"
                  strokeWidth="8"
                  fill="transparent"
                />
                <circle
                  cx="50"
                  cy="50"
                  r="42"
                  stroke="#2563eb"
                  strokeWidth="8"
                  strokeDasharray="264"
                  strokeDashoffset="66"
                  strokeLinecap="round"
                  fill="transparent"
                  className="animate-spin"
                  style={{ transformOrigin: '50% 50%', animationDuration: '4s' }}
                />
              </svg>

              <img
                src={selfieDataUrl}
                alt="Face selfie"
                className="absolute w-20 h-20 rounded-full object-cover border-2 border-white shadow-md"
              />
            </div>

            <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-amber-50 text-amber-800 rounded-full text-xs font-bold mb-2">
              <Clock className="w-3.5 h-3.5 text-amber-600" />
              Verification Review (25 Hours)
            </div>

            <h3 className="text-xl font-extrabold text-gray-900 mb-1">
              Verification Submitted!
            </h3>

            <p className="text-xs text-gray-600 mb-4 leading-relaxed">
              Review takes up to <strong>25 hours</strong>. You can continue using all features of the app right now!
            </p>

            <div className="bg-blue-50 border border-blue-200 rounded-2xl p-3 text-left mb-6">
              <div className="flex items-start gap-2">
                <Sparkles className="w-4 h-4 text-blue-600 mt-0.5 flex-shrink-0" />
                <p className="text-[11px] text-blue-900 leading-normal">
                  Your live face selfie is active. Only you can see yourself at your exact location on the map, and your face selfie appears on any Seeker post you share.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="w-full py-3.5 bg-[#242526] hover:bg-black text-white rounded-2xl font-bold shadow-md transition-all active:scale-95"
            >
              Continue to App
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
