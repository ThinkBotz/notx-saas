import React, { useState } from 'react';
import { Users, Search, ShieldCheck, Copy, Check, Eye, ArrowLeft } from 'lucide-react';
import {
  IssuedCertificate,
  CertificateTemplate,
  DEFAULT_CERTIFICATE_TEMPLATE,
} from '../types';
import CertificateCard from './CertificateCard';
import { Dialog, Button, Badge, Input, EmptyState } from './ui';

interface CertificateRecipientsModalProps {
  isOpen: boolean;
  onClose: () => void;
  eventTitle: string;
  eventDate?: string;
  eventVenue?: string;
  certificates: IssuedCertificate[];
  template?: CertificateTemplate;
}

export const CertificateRecipientsModal: React.FC<CertificateRecipientsModalProps> = ({
  isOpen,
  onClose,
  eventTitle,
  eventDate,
  eventVenue,
  certificates,
  template = DEFAULT_CERTIFICATE_TEMPLATE,
}) => {
  const [search, setSearch] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [previewCert, setPreviewCert] = useState<IssuedCertificate | null>(null);

  const filteredCerts = certificates.filter((c) => {
    const q = search.toLowerCase().trim();
    if (!q) return true;
    return (
      (c.studentName || '').toLowerCase().includes(q) ||
      (c.rollNumber || '').toLowerCase().includes(q) ||
      (c.certificateId || '').toLowerCase().includes(q) ||
      (c.department || '').toLowerCase().includes(q)
    );
  });

  const handleCopyId = (certId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(certId);
    setCopiedId(certId);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title="Certificate Recipients"
      description={`${eventTitle}${eventDate ? ` · ${eventDate}` : ''} · ${certificates.length} awardee${
        certificates.length === 1 ? '' : 's'
      }`}
      size="lg"
      mode="adaptive"
      footer={
        previewCert ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            leftIcon={<ArrowLeft className="w-3.5 h-3.5" />}
            onClick={() => setPreviewCert(null)}
          >
            Back to List
          </Button>
        ) : (
          <Button type="button" variant="secondary" size="sm" onClick={onClose}>
            Close
          </Button>
        )
      }
    >
      {previewCert ? (
        <CertificateCard
          template={template}
          studentName={previewCert.studentName}
          rollNumber={previewCert.rollNumber}
          event={{
            eventId: previewCert.eventId,
            tenantId: previewCert.tenantId,
            title: previewCert.eventTitle || eventTitle,
            category: 'Workshops',
            description: '',
            date: previewCert.eventDate || eventDate || '',
            startTime: '',
            endTime: '',
            duration: '',
            venue: previewCert.eventVenue || eventVenue || 'Campus Venue',
            facultyCoordinator: '',
            studentCoordinators: '',
            maxParticipants: 0,
            registrationDeadline: '',
            posterImage: '',
            createdAt: '',
          }}
          certificateId={previewCert.certificateId}
          issueDate={previewCert.issueDate}
        />
      ) : (
        <div className="space-y-4">
          <Input
            leftIcon={<Search className="w-4 h-4" />}
            placeholder="Search by student name, roll number, or certificate ID…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <div className="max-h-80 overflow-y-auto space-y-2 pr-1">
            {filteredCerts.length === 0 ? (
              <EmptyState
                icon={<Users className="w-5 h-5" />}
                title="No recipients found"
                description="No issued certificates match your search query."
                className="py-8"
              />
            ) : (
              filteredCerts.map((cert) => (
                <div
                  key={cert.certificateId}
                  className="p-3 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)] flex items-center justify-between gap-3 flex-wrap"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-semibold text-[var(--text-primary)] truncate">
                        {cert.studentName}
                      </span>
                      <Badge variant="neutral">{cert.rollNumber}</Badge>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => handleCopyId(cert.certificateId, e)}
                      className="inline-flex items-center gap-1.5 text-[11px] font-mono text-[var(--text-muted)] hover:text-[var(--accent)] cursor-pointer"
                    >
                      <ShieldCheck className="w-3 h-3 text-[var(--accent)]" />
                      <span>{cert.certificateId}</span>
                      {copiedId === cert.certificateId ? (
                        <Check className="w-3 h-3 text-[var(--success)]" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                    </button>
                  </div>

                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    leftIcon={<Eye className="w-3.5 h-3.5" />}
                    onClick={() => setPreviewCert(cert)}
                  >
                    Preview
                  </Button>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </Dialog>
  );
};

export default CertificateRecipientsModal;
