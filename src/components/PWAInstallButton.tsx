import React, { useState } from 'react';
import { usePWAInstall } from '../usePWAInstall';
import { Download } from 'lucide-react';
import { Dialog } from './ui/Dialog';
import { Button } from './ui/Button';
import { Badge } from './ui/Badge';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, isAndroid, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState<'ios' | 'android' | null>(null);

  if (isInstalled) {
    return null;
  }

  if (isIOS) {
    return (
      <>
        <Button
          size="sm"
          variant="primary"
          onClick={() => setShowGuide('ios')}
          leftIcon={<Download className="w-3.5 h-3.5" />}
          title="Add NOTX to iPhone / iPad Home Screen"
          className="!rounded-full"
        >
          <span className="hidden sm:inline">Install App</span>
          <span className="sm:hidden">Install</span>
        </Button>

        <Dialog
          isOpen={showGuide === 'ios'}
          onClose={() => setShowGuide(null)}
          title="Install on iPhone / iPad"
          description="Add NotX Connect to your Home Screen for full-screen standalone access."
          size="sm"
          footer={
            <Button fullWidth onClick={() => setShowGuide(null)}>
              Got It
            </Button>
          }
        >
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Badge variant="info">iOS Safari</Badge>
              <Badge variant="neutral">Standalone PWA</Badge>
            </div>
            <ol className="space-y-2 text-xs sm:text-sm text-[var(--text-secondary)] list-decimal pl-4">
              <li>
                Tap the <strong className="text-[var(--text-primary)]">Share</strong> icon (square with upward arrow) at the bottom of Safari.
              </li>
              <li>
                Scroll down and select <strong className="text-[var(--text-primary)]">Add to Home Screen</strong>.
              </li>
              <li>
                Tap <strong className="text-[var(--text-primary)]">Add</strong> in the top-right corner to finish.
              </li>
            </ol>
            <div className="p-3 rounded-xl bg-[var(--bg-surface-subtle)] border border-[var(--border-subtle)] text-xs text-[var(--text-secondary)]">
              Running from your Home Screen enables full-screen mode and instant pass access.
            </div>
          </div>
        </Dialog>
      </>
    );
  }

  if (isInstallable || isAndroid) {
    const handleAndroidClick = async () => {
      if (isInstallable) {
        const success = await install();
        if (!success && isAndroid) {
          setShowGuide('android');
        }
      } else {
        setShowGuide('android');
      }
    };

    return (
      <>
        <Button
          size="sm"
          variant="primary"
          onClick={handleAndroidClick}
          leftIcon={<Download className="w-3.5 h-3.5" />}
          title="Install app directly on your device"
          className="!rounded-full"
        >
          <span className="hidden sm:inline">Install App</span>
          <span className="sm:hidden">Install</span>
        </Button>

        <Dialog
          isOpen={showGuide === 'android'}
          onClose={() => setShowGuide(null)}
          title="Install Native WebAPK"
          description="Install NotX Connect directly from Google Chrome."
          size="sm"
          footer={
            <Button fullWidth onClick={() => setShowGuide(null)}>
              Got It
            </Button>
          }
        >
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Badge variant="success">WebAPK</Badge>
              <Badge variant="neutral">Native Android</Badge>
            </div>
            <ol className="space-y-2 text-xs sm:text-sm text-[var(--text-secondary)] list-decimal pl-4">
              <li>
                Tap the <strong className="text-[var(--text-primary)]">Menu (⋮)</strong> icon in Google Chrome.
              </li>
              <li>
                Select <strong className="text-[var(--text-primary)]">Install App</strong> or <strong className="text-[var(--text-primary)]">Add to Home screen</strong>.
              </li>
              <li>
                Confirm installation to generate the standalone app on your device.
              </li>
            </ol>
            <div className="p-3 rounded-xl bg-[var(--status-success-bg)] text-[var(--status-success)] text-xs space-y-1">
              <p className="font-semibold">Included benefits</p>
              <p>• Instant event pass access & attendance alerts</p>
              <p>• Silent background updates on every release</p>
            </div>
          </div>
        </Dialog>
      </>
    );
  }

  return null;
};

export default PWAInstallButton;
