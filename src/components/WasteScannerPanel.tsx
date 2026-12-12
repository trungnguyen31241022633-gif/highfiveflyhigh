import React, { useState, useRef, useEffect } from 'react';
import {
  Camera,
  Upload,
  CheckCircle2,
  RotateCcw,
  ScanLine,
  Scale,
  AlertTriangle,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type { DashboardPayload, VerifyWasteResponse } from '../types';
import { UI_COPY, type Lang } from '../i18n';

interface WasteScannerPanelProps {
  lang: Lang;
  code: string;
  onDataUpdated: (payload: DashboardPayload) => void;
}

// Vercel rejects request bodies over 4.5MB, so shrink photos before uploading.
function compressImage(dataUrl: string, maxSide = 1280, quality = 0.8): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      const ctx = canvas.getContext('2d');
      if (!ctx) return reject(new Error('Canvas not supported'));
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL('image/jpeg', quality));
    };
    img.onerror = () => reject(new Error('Cannot read image'));
    img.src = dataUrl;
  });
}

export const WasteScannerPanel: React.FC<WasteScannerPanelProps> = ({
  lang,
  code,
  onDataUpdated,
}) => {
  const t = UI_COPY[lang].scanner;
  const [captureMode, setCaptureMode] = useState<'upload' | 'camera'>('upload');
  const [weightKg, setWeightKg] = useState<string>('1.5');
  const [previewDataUrl, setPreviewDataUrl] = useState<string | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [verifyError, setVerifyError] = useState<string | null>(null);
  const [result, setResult] = useState<VerifyWasteResponse['verification'] | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  const startCamera = async () => {
    setCameraError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setCameraActive(true);
    } catch {
      setCameraError(t.cameraErr);
      setCameraActive(false);
    }
  };

  const handleCaptureSnapshot = () => {
    if (!videoRef.current) return;
    const video = videoRef.current;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 960;
    canvas.height = video.videoHeight || 720;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
    setPreviewDataUrl(dataUrl);
    setResult(null);
    setVerifyError(null);
    stopCamera();
  };

  const handleFileChange = (file: File | null) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setVerifyError(t.invalidFileErr);
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPreviewDataUrl(reader.result);
        setResult(null);
        setVerifyError(null);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleVerify = async () => {
    if (!previewDataUrl) {
      setVerifyError(t.needPhotoErr);
      return;
    }
    setVerifying(true);
    setVerifyError(null);
    setResult(null);

    try {
      const res = await fetch('/api/verify-waste', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code,
          imageBase64: await compressImage(previewDataUrl),
          mimeType: 'image/jpeg',
          weightKg: Number(weightKg) || undefined,
          lang,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setVerifyError(json.message || 'Unable to scan waste photo.');
        return;
      }

      setResult(json.verification);
      if (json.data) {
        onDataUpdated(json.data as DashboardPayload);
      }
    } catch {
      setVerifyError('Connection error while scanning your waste photo.');
    } finally {
      setVerifying(false);
    }
  };

  const resetScanner = () => {
    setPreviewDataUrl(null);
    setResult(null);
    setVerifyError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const binBadgeColor =
    result?.binColor === 'green'
      ? 'bg-emerald-600 text-white border-emerald-700'
      : result?.binColor === 'orange'
      ? 'bg-orange-600 text-white border-orange-700'
      : 'bg-sky-600 text-white border-sky-700';

  const binCardBg =
    result?.binColor === 'green'
      ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
      : result?.binColor === 'orange'
      ? 'bg-orange-50 border-orange-300 text-orange-950'
      : 'bg-sky-50 border-sky-300 text-sky-950';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-emerald-950/10 pb-5">
        <div>
          <p className="text-xs font-semibold text-emerald-700 mb-1">{t.kicker}</p>
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            {t.title}
          </h2>
          <p className="text-sm text-slate-600 mt-1 max-w-2xl">{t.subtitle}</p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl border border-slate-200 shrink-0">
          <button
            type="button"
            onClick={() => {
              setCaptureMode('upload');
              stopCamera();
            }}
            className={`btn-neon-outline px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
              captureMode === 'upload'
                ? 'bg-emerald-600 text-white border-emerald-600'
                : 'text-slate-700 hover:bg-white border-transparent'
            }`}
          >
            <Upload className="w-3.5 h-3.5" />
            <span>{t.uploadTab}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setCaptureMode('camera');
              setPreviewDataUrl(null);
              startCamera();
            }}
            className={`btn-neon-outline px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
              captureMode === 'camera'
                ? 'bg-emerald-600 text-white border-emerald-600'
                : 'text-slate-700 hover:bg-white border-transparent'
            }`}
          >
            <Camera className="w-3.5 h-3.5" />
            <span>{t.cameraTab}</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Direct Single-Step AI Photo Capture / Upload */}
        <div className="lg:col-span-7 bg-white/95 rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-5">
          <div>
            <p className="text-xs font-semibold text-slate-700 mb-2.5">{t.uploadHeading}</p>

            {captureMode === 'camera' && !previewDataUrl ? (
              <div className="rounded-xl border border-slate-200 bg-slate-950 overflow-hidden">
                {cameraError ? (
                  <div className="p-8 text-center text-white space-y-3">
                    <AlertTriangle className="w-8 h-8 text-amber-400 mx-auto" />
                    <p className="text-xs text-slate-200 max-w-md mx-auto">{cameraError}</p>
                    <button
                      type="button"
                      onClick={() => setCaptureMode('upload')}
                      className="btn-neon px-4 py-2 rounded-lg bg-emerald-600 text-white text-xs font-semibold cursor-pointer"
                    >
                      {t.switchUploadBtn}
                    </button>
                  </div>
                ) : (
                  <div className="relative">
                    <video
                      ref={videoRef}
                      playsInline
                      muted
                      className="w-full h-80 object-cover"
                    />
                    <div className="p-3 bg-slate-900 flex items-center justify-between">
                      <span className="text-xs text-emerald-200">
                        {cameraActive ? t.cameraReady : t.cameraStarting}
                      </span>
                      <button
                        type="button"
                        onClick={handleCaptureSnapshot}
                        disabled={!cameraActive}
                        className="btn-neon px-4 py-2 rounded-lg bg-emerald-600 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                      >
                        <Camera className="w-3.5 h-3.5" />
                        <span>{t.captureBtn}</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : previewDataUrl ? (
              <div className="rounded-xl border border-slate-200 overflow-hidden bg-slate-50">
                <img
                  src={previewDataUrl}
                  alt="Waste scan preview"
                  referrerPolicy="no-referrer"
                  className="w-full h-80 object-contain bg-slate-900/5"
                />
                <div className="p-3 bg-white border-t border-slate-200 flex items-center justify-between gap-3">
                  <span className="text-xs text-slate-600 truncate">{t.readyCheck}</span>
                  <button
                    type="button"
                    onClick={resetScanner}
                    className="btn-neon-outline px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>{t.retakeBtn}</span>
                  </button>
                </div>
              </div>
            ) : (
              <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const file = e.dataTransfer.files?.[0] || null;
                  handleFileChange(file);
                }}
                onClick={() => fileInputRef.current?.click()}
                className="rounded-xl border-2 border-dashed border-emerald-300 bg-emerald-50/40 hover:bg-emerald-50 transition-colors p-10 text-center cursor-pointer"
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleFileChange(e.target.files?.[0] || null)}
                  className="hidden"
                />
                <Upload className="w-9 h-9 text-emerald-600 mx-auto mb-3" />
                <p className="text-sm font-semibold text-slate-800">{t.dropTitle}</p>
                <p className="text-xs text-slate-500 mt-1">{t.dropHint}</p>
              </div>
            )}
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-3 border-t border-slate-100">
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
              <Scale className="w-4 h-4 text-emerald-600" />
              <span>{t.weightLabel}</span>
            </label>
            <div className="flex items-center gap-2">
              <input
                type="number"
                step="0.1"
                min="0.1"
                max="50"
                value={weightKg}
                onChange={(e) => setWeightKg(e.target.value)}
                className="w-28 px-3 py-1.5 rounded-lg border border-slate-300 text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
              <span className="text-xs text-slate-500">{t.weightHint}</span>
            </div>
          </div>

          {verifyError && (
            <div
              role="alert"
              className="rounded-xl bg-red-50 border border-red-200 p-3.5 text-xs text-red-900 flex items-start gap-2"
            >
              <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <span>{verifyError}</span>
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-1">
            <button
              type="button"
              onClick={handleVerify}
              disabled={verifying || !previewDataUrl}
              className="btn-neon w-full sm:w-auto px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 whitespace-nowrap"
            >
              <ScanLine className="w-4 h-4" />
              <span>{verifying ? t.verifyingBtn : t.verifyBtn}</span>
            </button>
          </div>
        </div>

        {/* Right: AI Result + Recommended Bin Color */}
        <div className="lg:col-span-5 bg-white/95 rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-5">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="text-base font-bold text-slate-900">{t.signalTitle}</h3>
            <span className="text-xs text-slate-500">{t.signalTag}</span>
          </div>

          {!result && !verifying && (
            <div className="space-y-4">
              <div className="rounded-xl overflow-hidden border border-slate-200">
                <img
                  src="/assets/aistudio/image_202680fd.png"
                  alt="TruckGreen color-coded waste sorting bins and collection compartments"
                  referrerPolicy="no-referrer"
                  className="w-full h-44 object-cover"
                />
              </div>

              <div className="space-y-2">
                <p className="text-xs font-bold text-slate-800">{t.binLegendTitle}</p>
                <div className="space-y-1.5 text-xs">
                  <div className="flex items-center gap-2.5 p-2 rounded-lg bg-sky-50 border border-sky-200 text-sky-950 font-medium">
                    <span className="w-4 h-4 rounded-sm bg-sky-600 shrink-0" />
                    <span>{t.binBlue}</span>
                  </div>
                  <div className="flex items-center gap-2.5 p-2 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-950 font-medium">
                    <span className="w-4 h-4 rounded-sm bg-emerald-600 shrink-0" />
                    <span>{t.binGreen}</span>
                  </div>
                  <div className="flex items-center gap-2.5 p-2 rounded-lg bg-orange-50 border border-orange-200 text-orange-950 font-medium">
                    <span className="w-4 h-4 rounded-sm bg-orange-600 shrink-0" />
                    <span>{t.binOrange}</span>
                  </div>
                </div>
              </div>

              <p className="text-xs text-slate-500 leading-relaxed">{t.awaitingDesc}</p>
            </div>
          )}

          {verifying && (
            <div className="py-12 text-center space-y-3">
              <Sparkles className="w-8 h-8 text-emerald-600 mx-auto animate-spin" />
              <p className="text-sm font-semibold text-slate-800">{t.inspectingTitle}</p>
              <p className="text-xs text-slate-500">{t.inspectingDesc}</p>
            </div>
          )}

          {result && (
            <div className="space-y-4">
              {/* Prominent Bin Color Recommendation Card */}
              <div className={`rounded-2xl p-4 border space-y-3 ${binCardBg}`}>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wide flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{t.greenLight}</span>
                  </span>
                </div>

                <div className="flex items-center gap-3.5 pt-1">
                  <div
                    className={`w-14 h-14 rounded-xl border flex flex-col items-center justify-center shrink-0 shadow-md ${binBadgeColor}`}
                  >
                    <Trash2 className="w-6 h-6" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold opacity-75">{t.putInBinLabel}</p>
                    <p className="text-lg font-extrabold leading-tight">
                      {result.binColorLabel}
                    </p>
                    <p className="text-xs font-semibold opacity-90 mt-0.5">
                      {result.binCompartment}
                    </p>
                  </div>
                </div>

                <p className="text-xs font-medium leading-relaxed pt-1 border-t border-current/15">
                  {result.feedback}
                </p>
              </div>

              <div className="grid grid-cols-3 gap-2.5 text-center">
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                  <p className="text-[11px] text-slate-500">{t.confLabel}</p>
                  <p className="text-lg font-bold text-slate-900 tabular-nums mt-0.5">
                    {result.confidence}%
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                  <p className="text-[11px] text-slate-500">{t.weightCardLabel}</p>
                  <p className="text-lg font-bold text-slate-900 tabular-nums mt-0.5">
                    {result.estimatedWeightKg} kg
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                  <p className="text-[11px] text-slate-500">{t.pointsCardLabel}</p>
                  <p className="text-lg font-bold tabular-nums mt-0.5 text-emerald-600">
                    +{result.pointsEarned}
                  </p>
                </div>
              </div>

              <div className="space-y-2 text-xs">
                <div>
                  <span className="font-semibold text-slate-700">{t.detectedLabel} </span>
                  <span className="text-slate-600">
                    {result.detectedItems.length > 0
                      ? result.detectedItems.join(', ')
                      : 'Recyclable items'}
                  </span>
                </div>
                <div>
                  <span className="font-semibold text-slate-700">{t.aiClassLabel} </span>
                  <span className="text-slate-900 font-medium">{result.actualCategory}</span>
                </div>
              </div>

              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5">
                <p className="text-xs font-bold text-slate-800 mb-1">{t.tipTitleCorrect}</p>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {result.correctiveGuidance}
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
