import React, { useState } from 'react';
import { Upload, FileCheck2, AlertTriangle, CheckCircle2, Clock, XCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { SupabaseSetupCard } from '../components/SupabaseSetupCard';
import type { DocumentType } from '../types/driver';

const REQUIRED_DOCS: Array<{
  type: DocumentType;
  label: string;
  description: string;
}> = [
  {
    type: 'driving_licence_front',
    label: 'Driving Licence (Front)',
    description: 'Clear photo showing licence number and validity date.',
  },
  {
    type: 'driving_licence_back',
    label: 'Driving Licence (Back)',
    description: 'Reverse side with vehicle class endorsements.',
  },
  {
    type: 'vehicle_rc',
    label: 'Vehicle Registration (RC)',
    description: 'Registration certificate matching your active vehicle.',
  },
  {
    type: 'government_id',
    label: 'Government Photo ID',
    description: 'National ID / Passport / Voter ID for identity verification.',
  },
  {
    type: 'insurance',
    label: 'Vehicle Insurance Certificate',
    description: 'Valid third-party or comprehensive coverage.',
  },
];

export const VerificationPage: React.FC = () => {
  const { configured, user, profile, documents, uploadVerificationDocument } = useAuth();
  const { showToast } = useToast();
  const [uploadingType, setUploadingType] = useState<DocumentType | null>(null);

  const handleUpload = async (docType: DocumentType, file: File | undefined) => {
    if (!file) return;
    setUploadingType(docType);
    try {
      await uploadVerificationDocument(docType, file);
      showToast('Document Uploaded', 'Saved securely for admin review.', 'success');
    } catch (err) {
      showToast('Upload Failed', err instanceof Error ? err.message : 'Unable to upload file.', 'error');
    } finally {
      setUploadingType(null);
    }
  };

  if (!configured) {
    return (
      <div className="space-y-6">
        <SupabaseSetupCard />
      </div>
    );
  }

  const status = profile?.account_status ?? 'Pending verification';

  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-white dark:bg-[#171426] border border-[#E8E5F3] dark:border-[#2A2442] p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300">
              <FileCheck2 className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                Driver Document Verification
              </h1>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Your documents are stored in a private Supabase Storage bucket accessible only to you and authorized Zaplocal verification administrators.
              </p>
            </div>
          </div>

          <div className="text-right">
            <p className="text-xs text-slate-500 dark:text-slate-400">Account Status</p>
            <p
              className={`mt-0.5 inline-flex items-center gap-1.5 text-sm font-bold ${
                status === 'Approved'
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : status === 'Rejected' || status === 'Suspended'
                    ? 'text-red-700 dark:text-red-400'
                    : 'text-orange-700 dark:text-orange-400'
              }`}
            >
              {status === 'Approved' ? (
                <CheckCircle2 className="h-4 w-4" />
              ) : status === 'Rejected' || status === 'Suspended' ? (
                <XCircle className="h-4 w-4" />
              ) : (
                <Clock className="h-4 w-4" />
              )}
              <span>{status}</span>
            </p>
          </div>
        </div>

        {profile?.rejection_reason && (
          <div className="mt-4 flex items-start gap-2.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 p-4 text-sm text-red-800 dark:text-red-200">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Admin Review Note</p>
              <p className="mt-0.5 text-xs">{profile.rejection_reason}</p>
            </div>
          </div>
        )}

        {!user && (
          <div className="mt-4 rounded-xl bg-[#F7F6FB] dark:bg-[#0D0B16] p-4 text-sm text-slate-600 dark:text-slate-300">
            Sign in or register a driver account to upload verification documents.
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {REQUIRED_DOCS.map((doc) => {
          const existing = documents.find((d) => d.doc_type === doc.type);
          const isUploading = uploadingType === doc.type;

          return (
            <div
              key={doc.type}
              className="rounded-2xl bg-white dark:bg-[#171426] border border-[#E8E5F3] dark:border-[#2A2442] p-5 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <h2 className="text-sm font-bold text-slate-900 dark:text-white">{doc.label}</h2>
                  {existing ? (
                    <span
                      className={`text-xs font-semibold capitalize ${
                        existing.verification_status === 'approved'
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : existing.verification_status === 'rejected'
                            ? 'text-red-700 dark:text-red-400'
                            : 'text-orange-700 dark:text-orange-400'
                      }`}
                    >
                      {existing.verification_status}
                    </span>
                  ) : (
                    <span className="text-xs text-slate-400">Not uploaded</span>
                  )}
                </div>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{doc.description}</p>
                {existing?.reviewer_notes && (
                  <p className="mt-2 text-xs text-red-600 dark:text-red-400">
                    Note: {existing.reviewer_notes}
                  </p>
                )}
              </div>

              <label
                className={`min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-[#E8E5F3] dark:border-[#2A2442] px-4 py-2 text-xs font-semibold transition-colors ${
                  user
                    ? 'cursor-pointer hover:bg-purple-50 dark:hover:bg-[#221D38] text-purple-800 dark:text-purple-200'
                    : 'opacity-50 cursor-not-allowed text-slate-400'
                }`}
              >
                <Upload className="h-4 w-4" />
                <span>
                  {isUploading
                    ? 'Uploading...'
                    : existing
                      ? 'Replace Document'
                      : 'Upload File (JPG/PNG/PDF)'}
                </span>
                <input
                  type="file"
                  accept="image/*,.pdf"
                  disabled={!user || isUploading}
                  className="hidden"
                  onChange={(e) => void handleUpload(doc.type, e.target.files?.[0])}
                />
              </label>
            </div>
          );
        })}
      </div>
    </div>
  );
};
