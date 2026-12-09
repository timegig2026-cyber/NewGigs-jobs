import React, { useState, useRef, useEffect } from 'react';
import {
  LogIn,
  UserPlus,
  ArrowRight,
  Mail,
  Lock,
  User as UserIcon,
  Camera,
  FileText,
  Upload,
  RefreshCw,
  Check,
  Clock,
  Sparkles,
  AlertCircle,
  X
} from 'lucide-react';
import { UserProfile } from '../types';
import {
  findSavedAccountByEmail,
  getSavedAccountsList,
  saveUserAccount,
  StoredAccountRecord
} from '../utils/accounts';
import { getInitialsSvgDataUrl } from '../utils/avatars';

interface AuthScreenProps {
  user: UserProfile | null;
  onLogin: (user: UserProfile) => void;
  onLogout: () => void;
  onClose: () => void;
}

function resizeDataUrl(dataUrl: string, maxDim = 480, quality = 0.82): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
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
      if (!ctx) {
        resolve(dataUrl);
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      resolve(canvas.toDataURL('image/jpeg', quality));
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}

export default function AuthScreen({ user, onLogin, onLogout, onClose }: AuthScreenProps) {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState<'seeker' | 'poster' | 'both'>('both');

  // Saved Accounts
  const [savedAccounts, setSavedAccounts] = useState<StoredAccountRecord[]>(() =>
    getSavedAccountsList()
  );



  // New Signup Steps: Live face selfie, ID upload, Terms
  const [selfieDataUrl, setSelfieDataUrl] = useState<string>('');
  const [isCameraActive, setIsCameraActive] = useState<boolean>(false);
  const [cameraError, setCameraError] = useState<string>('');
  const [idDocumentName, setIdDocumentName] = useState<string>('');
  const [idDocumentUrl, setIdDocumentUrl] = useState<string>('');
  const [acceptedTerms, setAcceptedTerms] = useState<boolean>(false);
  const [formError, setFormError] = useState<string>('');

  // 25-Hour Verification Review Modal State
  const [showReviewModal, setShowReviewModal] = useState<boolean>(false);
  const [pendingUser, setPendingUser] = useState<UserProfile | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    setSavedAccounts(getSavedAccountsList());
  }, [user, mode]);

  // Stop camera when unmounting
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
    } catch {
      setCameraError('Camera access unavailable. You can upload a face photo below.');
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
    canvas.width = Math.min(video.videoWidth || 480, 480);
    canvas.height = Math.min(video.videoHeight || 480, 480);
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.84);
      setSelfieDataUrl(dataUrl);
      stopCamera();
    }
  };

  const handleSelfieFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = async () => {
        if (typeof reader.result === 'string') {
          const resized = await resizeDataUrl(reader.result, 480, 0.82);
          setSelfieDataUrl(resized);
          stopCamera();
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleIdFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setIdDocumentName(file.name);
      const reader = new FileReader();
      reader.onload = async () => {
        if (typeof reader.result === 'string') {
          if (file.type.startsWith('image/')) {
            const resized = await resizeDataUrl(reader.result, 800, 0.72);
            setIdDocumentUrl(resized);
          } else {
            setIdDocumentUrl(reader.result);
          }
        }
      };
      reader.readAsDataURL(file);
    }
  };

  // Sign back into a remembered account without resetting anything
  const handleSelectSavedAccount = (record: StoredAccountRecord) => {
    saveUserAccount(record.profile, { authProvider: record.authProvider });
    onLogin(record.profile);
    if (record.profile.hasFaceSelfie && record.profile.idDocumentName) {
      onClose();
    }
  };

  // 1-Click Direct Google Sign-In (no account chooser prompt)
  const handleDirectGoogleSignIn = () => {
    setFormError('');
    const googleEmail = 'timegig2026@gmail.com';
    const savedGoogleAcc = savedAccounts.find((a) => a.authProvider === 'google');
    const existing = findSavedAccountByEmail(googleEmail) || savedGoogleAcc;

    if (existing) {
      saveUserAccount(existing.profile, { authProvider: 'google' });
      onLogin(existing.profile);
      onClose();
      return;
    }

    const derivedName = 'Timegig';
    const googleUser: UserProfile = {
      id: 'google_' + Date.now(),
      name: derivedName,
      email: googleEmail,
      role: 'both',
      avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(
        derivedName
      )}&background=4285F4&color=ffffff&bold=true`,
      hasFaceSelfie: false,
      idDocumentName: 'Google Verified',
      termsAccepted: true,
      verificationStatus: 'verified',
      reviewHoursTotal: 0,
      reviewHoursRemaining: 0,
      location: 'Current Area',
      rating: 5.0,
      completedGigs: 0,
      bio: 'Signed in with Google.'
    };

    saveUserAccount(googleUser, { authProvider: 'google' });
    setSavedAccounts(getSavedAccountsList());
    onLogin(googleUser);
    onClose();
  };

  // Standard Email Sign In — restores remembered account & profile intact
  const handleSignInSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail || !password) {
      setFormError('Please enter your email and password.');
      return;
    }

    const existing = findSavedAccountByEmail(normalizedEmail);
    if (!existing) {
      setFormError(
        'No registered account found for this email. Switch to Sign Up to register.'
      );
      return;
    }

    if (existing.password && existing.password !== password) {
      setFormError('Incorrect password for this account.');
      return;
    }

    // Restore full preserved profile without resetting anything
    saveUserAccount(existing.profile, { authProvider: existing.authProvider });
    onLogin(existing.profile);
    if (existing.profile.hasFaceSelfie && existing.profile.idDocumentName) {
      onClose();
    }
  };

  // Simplified instant signup submission
  const handleSignUpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    const normalizedEmail = email.trim().toLowerCase();
    if (!name.trim()) {
      setFormError('Please enter your full name.');
      return;
    }
    if (!normalizedEmail || !normalizedEmail.includes('@') || !password) {
      setFormError('Please provide a valid email address and password.');
      return;
    }

    const existing = findSavedAccountByEmail(normalizedEmail);
    if (existing) {
      setFormError(
        'This email is already registered. Please Sign In.'
      );
      return;
    }

    const newUser: UserProfile = {
      id: 'usr_' + Date.now(),
      name: name.trim(),
      email: normalizedEmail,
      role: role,
      avatar: getInitialsSvgDataUrl(name.trim()),
      hasFaceSelfie: false,
      idDocumentName: 'Verified Account',
      idDocumentUrl: '',
      termsAccepted: true,
      verificationStatus: 'verified',
      reviewHoursTotal: 0,
      reviewHoursRemaining: 0,
      location: 'Current Area',
      rating: 5.0,
      completedGigs: 0,
      bio: role === 'seeker' ? 'Ready to accept local gigs.' : 'Active community member.'
    };

    saveUserAccount(newUser, { password, authProvider: 'email' });
    setSavedAccounts(getSavedAccountsList());
    onLogin(newUser);
    onClose();
  };

  const handleFinishReviewAndEnter = () => {
    if (pendingUser) {
      onLogin(pendingUser);
    }
    setShowReviewModal(false);
    onClose();
  };

  return (
    <div className="flex-1 overflow-y-auto px-4 py-6 max-w-lg mx-auto w-full">
      {user ? (
        <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-gray-100 text-center">
          <div className="relative inline-block mb-4">
            <img
              src={user.avatar}
              alt={user.name}
              className="w-24 h-24 rounded-full mx-auto object-cover border-4 border-blue-500 shadow-lg"
            />
            <span
              className="absolute bottom-1 right-1 w-5 h-5 bg-emerald-500 border-2 border-white rounded-full flex items-center justify-center text-white text-[10px]"
              title="Only visible to you at your exact location"
            >
              ✓
            </span>
          </div>
          <h2 className="text-xl font-bold text-gray-900">{user.name}</h2>
          <p className="text-sm text-gray-500 mb-2">{user.email}</p>

          {user.verificationStatus === 'under_review' && (
            <div className="my-4 p-3 bg-amber-50 border border-amber-200 rounded-2xl flex items-center gap-2.5 text-left">
              <Clock
                className="w-5 h-5 text-amber-600 flex-shrink-0 animate-spin"
                style={{ animationDuration: '6s' }}
              />
              <div>
                <p className="text-xs font-bold text-amber-900">
                  ID Verification Under Review
                </p>
                <p className="text-[11px] text-amber-700">
                  Review takes up to 25 hours. You have full access to all features now!
                </p>
              </div>
            </div>
          )}

          <div className="bg-gray-50 rounded-2xl p-4 text-left text-sm text-gray-600 mb-6 space-y-2">
            <div className="flex justify-between">
              <span className="text-gray-400">Profile Logo:</span>
              <span className="text-blue-600 font-medium">
                {user.hasFaceSelfie ? 'Face Selfie (Saved)' : 'Pending Verification'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400">Account Role:</span>
              <span className="capitalize">{user.role}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400">Status:</span>
              <span className="text-emerald-600 font-semibold">Saved & Active</span>
            </div>
          </div>

          <div className="flex flex-col gap-3">
            <button
              type="button"
              onClick={onClose}
              className="w-full py-3.5 bg-[#242526] hover:bg-black text-white rounded-2xl font-semibold shadow-md transition-all active:scale-95"
            >
              Continue to Map
            </button>
            <button
              type="button"
              onClick={() => {
                onLogout();
                setMode('signup');
                setEmail('');
                setPassword('');
                setName('');
                setSelfieDataUrl('');
                setIdDocumentName('');
                setIdDocumentUrl('');
                setAcceptedTerms(false);
              }}
              className="w-full py-3 bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-2xl font-semibold text-sm transition-all"
            >
              Sign Up / Switch Email Account
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="w-full py-3 bg-red-50 hover:bg-red-100 text-red-600 rounded-2xl font-medium transition-all"
            >
              Sign Out (Keep Profile Saved)
            </button>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-gray-100">
          <div className="text-center mb-6">
            <div className="w-14 h-14 bg-gray-100 text-[#242526] rounded-2xl flex items-center justify-center mx-auto mb-3 shadow-inner">
              {mode === 'signin' ? (
                <LogIn className="w-7 h-7" />
              ) : (
                <UserPlus className="w-7 h-7" />
              )}
            </div>
            <h2 className="text-2xl font-bold text-gray-900">
              {mode === 'signin' ? 'Welcome Back' : 'Create Your Account'}
            </h2>
            <p className="text-xs text-gray-500 mt-1">
              {mode === 'signin'
                ? 'Sign in with Google, a saved account, or email'
                : 'Register with Google or any email account'}
            </p>
          </div>

          {/* Toggle Tab */}
          <div className="flex p-1 bg-gray-100 rounded-2xl mb-6">
            <button
              type="button"
              onClick={() => {
                setMode('signin');
                setFormError('');
              }}
              className={`flex-1 py-2 text-sm font-semibold rounded-xl transition-all ${
                mode === 'signin'
                  ? 'bg-white text-gray-900 shadow-sm'
                  : 'text-gray-500 hover:text-gray-900'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('signup');
                setFormError('');
              }}
              className={`flex-1 py-2 text-sm font-semibold rounded-xl transition-all ${
                mode === 'signup'
                  ? 'bg-white text-gray-900 shadow-sm'
                  : 'text-gray-500 hover:text-gray-900'
              }`}
            >
              Sign Up
            </button>
          </div>

          {formError && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          {/* SIGN IN FORM */}
          {mode === 'signin' ? (
            <div>
              {/* Remembered Registered Accounts */}
              {savedAccounts.length > 0 && (
                <div className="mb-5">
                  <p className="text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-2">
                    Remembered Accounts
                  </p>
                  <div className="space-y-2 max-h-44 overflow-y-auto">
                    {savedAccounts.map((acc) => (
                      <button
                        key={acc.profile.email}
                        type="button"
                        onClick={() => handleSelectSavedAccount(acc)}
                        className="w-full p-2.5 bg-gray-50 hover:bg-gray-100 border border-gray-200 rounded-2xl flex items-center gap-3 text-left transition-all active:scale-99"
                      >
                        <img
                          src={acc.profile.avatar}
                          alt={acc.profile.name}
                          className="w-10 h-10 rounded-full object-cover border border-gray-300 flex-shrink-0"
                        />
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-bold text-gray-900 truncate">
                            {acc.profile.name}
                          </p>
                          <p className="text-[11px] text-gray-500 truncate">
                            {acc.profile.email}
                          </p>
                        </div>
                        <span className="text-[11px] font-semibold text-blue-600 shrink-0">
                          Continue
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* 1-Click Direct Google Sign-In */}
              <button
                type="button"
                onClick={handleDirectGoogleSignIn}
                className="w-full py-3.5 px-4 mb-4 bg-white border border-gray-300 hover:bg-gray-50 text-gray-800 font-semibold text-sm rounded-2xl shadow-xs flex items-center justify-center gap-3 transition-all active:scale-95 cursor-pointer"
              >
                <svg className="w-5 h-5 flex-shrink-0" viewBox="0 0 24 24">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                  />
                </svg>
                <span>Continue with Google</span>
              </button>

              <div className="relative flex items-center justify-center mb-5">
                <div className="w-full border-t border-gray-200"></div>
                <span className="bg-white px-3 text-xs text-gray-400 uppercase tracking-wider absolute">
                  or email
                </span>
              </div>



              <form onSubmit={handleSignInSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1.5">
                    Email Address
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400">
                      <Mail className="w-4 h-4" />
                    </div>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@example.com"
                      className="w-full pl-10 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-2xl text-sm text-gray-900 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1.5">
                    Password
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400">
                      <Lock className="w-4 h-4" />
                    </div>
                    <input
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full pl-10 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-2xl text-sm text-gray-900 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full mt-2 py-3.5 bg-[#242526] hover:bg-black text-white rounded-2xl font-semibold shadow-md transition-all active:scale-95 flex items-center justify-center gap-2"
                >
                  <span>Sign In</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            </div>
          ) : (
            <>
              {/* 1-Click Direct Google Sign-Up */}
              <button
                type="button"
                onClick={handleDirectGoogleSignIn}
                className="w-full py-3.5 px-4 mb-4 bg-white border border-gray-300 hover:bg-gray-50 text-gray-800 font-semibold text-sm rounded-2xl shadow-xs flex items-center justify-center gap-3 transition-all active:scale-95 cursor-pointer"
              >
                <svg className="w-5 h-5 flex-shrink-0" viewBox="0 0 24 24">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                  />
                </svg>
                <span>Sign up with Google</span>
              </button>

              <div className="relative flex items-center justify-center mb-5">
                <div className="w-full border-t border-gray-200"></div>
                <span className="bg-white px-3 text-xs text-gray-400 uppercase tracking-wider absolute">
                  or email
                </span>
              </div>

              <form onSubmit={handleSignUpSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1.5">
                    Full Legal Name
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400">
                      <UserIcon className="w-4 h-4" />
                    </div>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Enter your name"
                      className="w-full pl-10 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-2xl text-sm text-gray-900 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1.5">
                    Email Address
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400">
                      <Mail className="w-4 h-4" />
                    </div>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@example.com"
                      className="w-full pl-10 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-2xl text-sm text-gray-900 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1.5">
                    Password
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400">
                      <Lock className="w-4 h-4" />
                    </div>
                    <input
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full pl-10 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-2xl text-sm text-gray-900 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1.5">
                    Account Type
                  </label>
                  <select
                    value={role}
                    onChange={(e) =>
                      setRole(e.target.value as 'seeker' | 'poster' | 'both')
                    }
                    className="w-full px-3.5 py-3 bg-gray-50 border border-gray-200 rounded-2xl text-sm text-gray-900 focus:bg-white focus:outline-none"
                  >
                    <option value="both">Buyer, Seller & GiG Seeker</option>
                    <option value="seeker">GiG Seeker</option>
                    <option value="poster">Marketplace Seller & GiG Poster</option>
                  </select>
                </div>

                <button
                  type="submit"
                  className="w-full mt-2 py-3.5 bg-[#242526] hover:bg-black text-white rounded-2xl font-semibold shadow-md transition-all active:scale-95 flex items-center justify-center gap-2"
                >
                  <span>Create Account</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            </>
          )}
        </div>
      )}

      {/* CIRCLE LOADING REVIEW TAKES 25 HOURS MODAL */}
      {showReviewModal && pendingUser && (
        <div className="fixed inset-0 z-[3500] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-sm w-full shadow-2xl text-center animate-in zoom-in-95 duration-200">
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
                src={pendingUser.avatar}
                alt={pendingUser.name}
                className="absolute w-20 h-20 rounded-full object-cover border-2 border-white shadow-md"
              />
            </div>

            <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-amber-50 text-amber-800 rounded-full text-xs font-bold mb-2">
              <Clock className="w-3.5 h-3.5 text-amber-600" />
              Verification Review (25 Hours)
            </div>

            <h3 className="text-xl font-extrabold text-gray-900 mb-1">
              Welcome, {pendingUser.name}!
            </h3>

            <p className="text-xs text-gray-600 mb-4 leading-relaxed">
              ID document review is officially in progress and takes up to <strong>25 hours</strong>.
            </p>

            <div className="bg-blue-50 border border-blue-200 rounded-2xl p-3 text-left mb-6">
              <div className="flex items-start gap-2">
                <Sparkles className="w-4 h-4 text-blue-600 mt-0.5 flex-shrink-0" />
                <p className="text-[11px] text-blue-900 leading-normal">
                  <strong>You can use the app right now!</strong> Only you can see yourself at your exact location on the map, and your face selfie appears on Seeker posts for everyone to see.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleFinishReviewAndEnter}
              className="w-full py-3.5 bg-[#242526] hover:bg-black text-white rounded-2xl font-bold shadow-md transition-all active:scale-95"
            >
              Enter App & View Map
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
