import React, { useEffect, useRef, useState } from 'react';
import { Image, RefreshCw, AlertCircle, CheckCircle2 } from 'lucide-react';
import { Html5Qrcode, CameraDevice } from 'html5-qrcode';
import { fireConfetti } from '../utils/confetti';
import { Button, Select, Badge } from './ui';

interface QRCameraScannerProps {
  onScan: (decodedText: string) => void;
  onError?: (error: any) => void;
}

export default function QRCameraScanner({ onScan, onError }: QRCameraScannerProps) {
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const onScanRef = useRef(onScan);
  const onErrorRef = useRef(onError);

  const [cameras, setCameras] = useState<CameraDevice[]>([]);
  const [selectedCameraId, setSelectedCameraId] = useState<string>('');
  const [isScanning, setIsScanning] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [lastScanned, setLastScanned] = useState<string | null>(null);
  const [isProcessingFile, setIsProcessingFile] = useState(false);
  const [isFlashActive, setIsFlashActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const lastScanTimeRef = useRef<{ text: string; time: number }>({ text: '', time: 0 });

  useEffect(() => {
    onScanRef.current = onScan;
    onErrorRef.current = onError;
  }, [onScan, onError]);

  useEffect(() => {
    let isMounted = true;
    async function initCameras() {
      try {
        const devices = await Html5Qrcode.getCameras();
        if (!isMounted) return;
        if (devices && devices.length > 0) {
          setCameras(devices);
          const backCam = devices.find((d) =>
            /back|rear|environment|primary/i.test(d.label)
          );
          setSelectedCameraId(backCam ? backCam.id : devices[0].id);
        } else {
          setSelectedCameraId('default');
        }
      } catch (err: any) {
        if (!isMounted) return;
        console.warn('Could not enumerate cameras, falling back to facingMode constraints:', err);
        setSelectedCameraId('default');
      }
    }
    initCameras();
    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (!selectedCameraId) return;

    let isMounted = true;
    const elementId = 'qr-reader-viewport';

    const startScanner = async () => {
      setCameraError(null);
      if (scannerRef.current) {
        try {
          if (scannerRef.current.isScanning) {
            await scannerRef.current.stop();
          }
          scannerRef.current.clear();
        } catch (e) {
          console.warn('Error cleaning up previous scanner', e);
        }
      }

      if (!isMounted) return;
      const scanner = new Html5Qrcode(elementId);
      scannerRef.current = scanner;

      const qrConfig = {
        fps: 15,
        qrbox: (viewfinderWidth: number, viewfinderHeight: number) => {
          const edge = Math.floor(Math.min(viewfinderWidth, viewfinderHeight) * 0.85);
          return { width: Math.max(220, edge), height: Math.max(220, edge) };
        },
        aspectRatio: 1.0,
      };

      const handleSuccess = (decodedText: string) => {
        const now = Date.now();
        if (
          lastScanTimeRef.current.text === decodedText &&
          now - lastScanTimeRef.current.time < 2500
        ) {
          return;
        }
        lastScanTimeRef.current = { text: decodedText, time: now };
        setLastScanned(decodedText);
        setIsFlashActive(true);
        setTimeout(() => setIsFlashActive(false), 400);
        try {
          fireConfetti(1600);
        } catch {
          // ignore
        }
        onScanRef.current?.(decodedText);
      };

      const handleFrameMiss = () => {};

      try {
        if (selectedCameraId !== 'default') {
          await scanner.start(selectedCameraId, qrConfig, handleSuccess, handleFrameMiss);
        } else {
          try {
            await scanner.start({ facingMode: 'environment' }, qrConfig, handleSuccess, handleFrameMiss);
          } catch (envErr) {
            console.warn('FacingMode environment failed, trying user camera...', envErr);
            await scanner.start({ facingMode: 'user' }, qrConfig, handleSuccess, handleFrameMiss);
          }
        }
        if (isMounted) setIsScanning(true);
      } catch (err: any) {
        if (!isMounted) return;
        console.error('Camera start error:', err);
        setIsScanning(false);
        let errorMsg = 'Unable to start camera.';
        if (err?.name === 'NotAllowedError' || err?.message?.includes('Permission denied')) {
          errorMsg = 'Camera permission denied. Please allow camera access in browser settings.';
        } else if (err?.name === 'NotFoundError' || err?.name === 'DevicesNotFoundError') {
          errorMsg = 'No video camera detected on this device.';
        } else if (err?.name === 'NotReadableError') {
          errorMsg = 'Camera is currently used by another application.';
        }
        setCameraError(errorMsg);
        onErrorRef.current?.(new Error(errorMsg));
      }
    };

    startScanner();

    return () => {
      isMounted = false;
      if (scannerRef.current) {
        try {
          if (scannerRef.current.isScanning) {
            scannerRef.current.stop().catch(console.error);
          }
          scannerRef.current.clear();
        } catch (e) {
          console.warn('Unmount cleanup error:', e);
        }
      }
    };
  }, [selectedCameraId]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsProcessingFile(true);
    setCameraError(null);

    try {
      let scanner = scannerRef.current;
      if (!scanner) {
        scanner = new Html5Qrcode('qr-reader-viewport');
      }
      const decodedResult = await scanner.scanFile(file, true);
      setLastScanned(decodedResult);
      setIsFlashActive(true);
      setTimeout(() => setIsFlashActive(false), 400);
      try {
        fireConfetti(1600);
      } catch {
        // ignore
      }
      onScanRef.current?.(decodedResult);
    } catch (err: any) {
      console.warn('File scan error:', err);
      const msg =
        'No valid QR code found in this image. Please upload a clear photo of the QR code.';
      setCameraError(msg);
      onErrorRef.current?.(new Error(msg));
    } finally {
      setIsProcessingFile(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  return (
    <div className="w-full max-w-sm mx-auto space-y-3">
      {/* Scanner Viewport */}
      <div className="relative w-full aspect-square bg-black rounded-2xl overflow-hidden flex items-center justify-center border border-[var(--border-subtle)] shadow-md">
        <div id="qr-reader-viewport" className="w-full h-full object-cover" />

        {isScanning && !cameraError && (
          <>
            <div className="pointer-events-none absolute top-3 inset-x-3 flex items-center justify-between z-10 px-3 py-1.5 rounded-xl bg-black/70 backdrop-blur-md border border-white/15 text-white text-[11px] font-mono">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                Live Optical Sensor
              </span>
              <span className="text-[var(--accent)] font-semibold">READY</span>
            </div>

            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <div className="w-52 h-52 sm:w-60 sm:h-60 relative rounded-2xl border border-dashed border-white/40 bg-black/10 overflow-hidden">
                <div className="absolute top-0 left-0 w-7 h-7 border-t-[3px] border-l-[3px] border-[var(--accent)] rounded-tl-xl" />
                <div className="absolute top-0 right-0 w-7 h-7 border-t-[3px] border-r-[3px] border-[var(--accent)] rounded-tr-xl" />
                <div className="absolute bottom-0 left-0 w-7 h-7 border-b-[3px] border-l-[3px] border-[var(--accent)] rounded-bl-xl" />
                <div className="absolute bottom-0 right-0 w-7 h-7 border-b-[3px] border-r-[3px] border-[var(--accent)] rounded-br-xl" />
                <div className="absolute left-0 right-0 h-0.5 bg-[var(--accent)] nb-laser-sweep" />
              </div>

              <span className="absolute bottom-3 px-3 py-1 rounded-full bg-black/75 backdrop-blur-md border border-white/15 text-white text-[10px] font-mono">
                Align QR ticket inside frame
              </span>
            </div>
          </>
        )}

        {isFlashActive && (
          <div className="absolute inset-0 bg-emerald-500/35 z-20 pointer-events-none flex items-center justify-center">
            <Badge variant="success" icon={<CheckCircle2 className="w-3.5 h-3.5" />}>
              Code Verified
            </Badge>
          </div>
        )}

        {cameraError && (
          <div className="absolute inset-0 bg-neutral-950/95 p-5 flex flex-col items-center justify-center text-center space-y-3 z-10 text-white">
            <div className="w-12 h-12 rounded-2xl bg-rose-500/20 text-rose-400 flex items-center justify-center border border-rose-500/30">
              <AlertCircle className="w-6 h-6" />
            </div>
            <p className="text-xs text-rose-200 font-medium px-2">{cameraError}</p>
            <p className="text-[11px] text-neutral-400">
              You can upload a screenshot or photo of the QR code below.
            </p>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
              onClick={() => setSelectedCameraId((prev) => (prev === 'default' ? '' : 'default'))}
            >
              Retry Camera
            </Button>
          </div>
        )}

        {!isScanning && !cameraError && (
          <div className="absolute inset-0 flex flex-col items-center justify-center space-y-2 text-white">
            <RefreshCw className="w-6 h-6 animate-spin text-[var(--accent)]" />
            <span className="text-xs font-mono text-neutral-300">Starting camera…</span>
          </div>
        )}
      </div>

      {/* Camera Switcher & Image Scan */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
        {cameras.length > 1 && (
          <Select
            value={selectedCameraId}
            onChange={(e) => setSelectedCameraId(e.target.value)}
            containerClassName="flex-1"
          >
            {cameras.map((c, idx) => (
              <option key={c.id} value={c.id}>
                {c.label || `Camera ${idx + 1}`}
              </option>
            ))}
          </Select>
        )}

        <input
          type="file"
          ref={fileInputRef}
          accept="image/*"
          className="hidden"
          onChange={handleFileUpload}
        />
        <Button
          type="button"
          variant="outline"
          size="sm"
          loading={isProcessingFile}
          leftIcon={<Image className="w-4 h-4" />}
          onClick={() => fileInputRef.current?.click()}
          className="flex-1"
        >
          {isProcessingFile ? 'Reading QR…' : 'Scan from Image'}
        </Button>
      </div>

      {lastScanned && (
        <div className="p-2.5 rounded-xl bg-[var(--success-soft)] border border-[var(--success)]/30 text-xs font-mono text-[var(--success)] flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 truncate">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            Last scan: {lastScanned}
          </span>
        </div>
      )}
    </div>
  );
}
