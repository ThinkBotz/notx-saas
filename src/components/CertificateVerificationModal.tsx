import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  Search,
  CheckCircle2,
  AlertTriangle,
  Award,
  Hash,
  Copy,
  Check,
} from 'lucide-react';
import { IssuedCertificate, CertificateTemplate, DEFAULT_CERTIFICATE_TEMPLATE, Tenant } from '../types';
import { verifyCertificateById } from '../firebase';
import CertificateCard from './CertificateCard';
import { Dialog } from './ui/Dialog';
import { Button } from './ui/Button';
import { Input } from './ui/Input';

interface CertificateVerificationModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialId?: string;
  template?: CertificateTemplate;
  activeTenant?: Tenant | null;
}

export const CertificateVerificationModal: React.FC<CertificateVerificationModalProps> = ({
  isOpen,
  onClose,
  initialId = '',
  template = DEFAULT_CERTIFICATE_TEMPLATE,
  activeTenant,
}) => {
  const [certIdInput, setCertIdInput] = useState(initialId);
  const [isVerifying, setIsVerifying] = useState(false);
  const [verifiedCert, setVerifiedCert] = useState<IssuedCertificate | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (initialId) {
      setCertIdInput(initialId);
    }
  }, [initialId]);

  if (!isOpen) return null;

  const handleVerify = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const cleanId = certIdInput.trim();
    if (!cleanId) return;

    setIsVerifying(true);
    setErrorMsg(null);
    setHasSearched(true);
    setVerifiedCert(null);

    try {
      const result = await verifyCertificateById(cleanId);
      if (result) {
        setVerifiedCert(result);
      } else {
        setErrorMsg(`No active certificate found matching "${cleanId}". Please check the ID and try again.`);
      }
    } catch (err) {
      console.error(err);
      setErrorMsg('Verification request failed. Please check network connection.');
    } finally {
      setIsVerifying(false);
    }
  };

  const handleCopy = () => {
    if (!verifiedCert) return;
    navigator.clipboard.writeText(verifiedCert.certificateId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title={
        <span className="flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-[var(--status-success)]" />
          <span>Certificate Verifier</span>
        </span>
      }
      description="Authenticate any departmental certificate ID against the credential registry"
      size="lg"
      footer={
        <div className="w-full flex items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
          <span className="truncate">
            {(activeTenant?.name || activeTenant?.shortCode || 'Institutional').toUpperCase()} Credential Registry
          </span>
          <Button size="sm" variant="secondary" onClick={onClose}>
            Close
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        <form onSubmit={handleVerify} className="flex flex-col sm:flex-row gap-2">
          <div className="flex-1 min-w-0">
            <Input
              type="text"
              placeholder={`e.g. CERT-${activeTenant?.shortCode || 'ORG'}-0501-A4B2`}
              value={certIdInput}
              onChange={(e) => setCertIdInput(e.target.value)}
              leftIcon={<Hash className="w-4 h-4" />}
              className="font-mono uppercase"
            />
          </div>
          <Button
            type="submit"
            loading={isVerifying}
            disabled={!certIdInput.trim()}
            leftIcon={<Search className="w-4 h-4" />}
            className="sm:w-auto w-full"
          >
            {isVerifying ? 'Checking…' : 'Verify ID'}
          </Button>
        </form>

        {isVerifying && (
          <div className="py-10 text-center space-y-3">
            <div className="w-9 h-9 border-2 border-[var(--border-strong)] border-t-[var(--tenant-accent)] rounded-full animate-spin mx-auto" />
            <p className="text-xs text-[var(--text-secondary)]">
              Validating cryptographic record in database…
            </p>
          </div>
        )}

        {!isVerifying && errorMsg && (
          <div className="p-4 rounded-2xl bg-[var(--status-danger-bg)] text-[var(--status-danger)] flex items-start gap-3 text-xs">
            <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <div className="font-semibold">Verification Failed</div>
              <p className="leading-relaxed">{errorMsg}</p>
            </div>
          </div>
        )}

        {!isVerifying && verifiedCert && (
          <div className="space-y-4 animate-fadeIn">
            <div className="p-4 rounded-2xl bg-[var(--status-success-bg)] text-[var(--status-success)] flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <div className="w-9 h-9 rounded-xl bg-[var(--bg-surface)] flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-5 h-5 text-[var(--status-success)]" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-bold truncate">Official Verified Credential</div>
                  <div className="text-xs opacity-90 truncate">
                    Tamper-evident record authenticated in institutional database
                  </div>
                </div>
              </div>
              <Button
                size="sm"
                variant="secondary"
                onClick={handleCopy}
                leftIcon={copied ? <Check className="w-3.5 h-3.5 text-[var(--status-success)]" /> : <Copy className="w-3.5 h-3.5" />}
              >
                {copied ? 'Copied' : 'Copy ID'}
              </Button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              <div className="bg-[var(--bg-surface-subtle)] rounded-xl p-3">
                <span className="text-[11px] text-[var(--text-secondary)] block">Recipient Name</span>
                <div className="text-sm font-bold text-[var(--text-primary)] truncate mt-0.5">
                  {verifiedCert.studentName}
                </div>
              </div>
              <div className="bg-[var(--bg-surface-subtle)] rounded-xl p-3">
                <span className="text-[11px] text-[var(--text-secondary)] block">Roll Number</span>
                <div className="text-sm font-bold text-[var(--tenant-accent)] font-mono truncate mt-0.5">
                  {verifiedCert.rollNumber}
                </div>
              </div>
              <div className="bg-[var(--bg-surface-subtle)] rounded-xl p-3">
                <span className="text-[11px] text-[var(--text-secondary)] block">Event Title</span>
                <div className="text-sm font-semibold text-[var(--text-primary)] truncate mt-0.5">
                  {verifiedCert.eventTitle}
                </div>
              </div>
              <div className="bg-[var(--bg-surface-subtle)] rounded-xl p-3">
                <span className="text-[11px] text-[var(--text-secondary)] block">Issue Date</span>
                <div className="text-sm font-semibold text-[var(--text-primary)] font-mono mt-0.5">
                  {verifiedCert.eventDate || verifiedCert.issueDate}
                </div>
              </div>
              <div className="bg-[var(--bg-surface-subtle)] rounded-xl p-3 sm:col-span-2">
                <span className="text-[11px] text-[var(--text-secondary)] block">Certificate ID</span>
                <div className="font-mono font-semibold text-[var(--status-success)] text-xs mt-0.5 break-all">
                  {verifiedCert.certificateId}
                </div>
              </div>
            </div>

            <div className="rounded-2xl p-3 bg-[var(--bg-surface-subtle)] border border-[var(--border-subtle)] space-y-2">
              <span className="text-xs font-medium text-[var(--text-secondary)] block">
                Original Certificate Render
              </span>
              <CertificateCard
                template={template}
                studentName={verifiedCert.studentName}
                rollNumber={verifiedCert.rollNumber}
                event={{
                  title: verifiedCert.eventTitle,
                  date: verifiedCert.eventDate,
                  venue: verifiedCert.eventVenue,
                }}
                certificateId={verifiedCert.certificateId}
                issueDate={verifiedCert.issueDate}
              />
            </div>
          </div>
        )}

        {!hasSearched && (
          <div className="text-center py-8 px-4 space-y-2 text-[var(--text-secondary)]">
            <Award className="w-10 h-10 mx-auto opacity-40" />
            <p className="text-sm font-semibold text-[var(--text-primary)]">
              Institutional Verification Registry
            </p>
            <p className="text-xs max-w-sm mx-auto leading-relaxed">
              Enter any Certificate ID above to verify its authenticity, issuing body, and recipient credentials.
            </p>
          </div>
        )}
      </div>
    </Dialog>
  );
};

export default CertificateVerificationModal;
