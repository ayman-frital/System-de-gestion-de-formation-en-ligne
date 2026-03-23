import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../services/api.js';

function formatDate(value) {
  if (!value) return 'N/A';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'N/A';
  return date.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

function StatusIcon({ valid }) {
  if (valid) {
    return (
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
        <svg className="h-8 w-8" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
        </svg>
      </div>
    );
  }

  return (
    <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-rose-100 text-rose-600">
      <svg className="h-8 w-8" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
      </svg>
    </div>
  );
}

export default function VerifyCertificatePage() {
  const { certificateId } = useParams();
  const [loading, setLoading] = useState(true);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const fetchVerification = useCallback(async () => {
    if (!certificateId) {
      setError('Certificate ID is missing.');
      setLoading(false);
      return;
    }

    setLoading(true);
    setError('');
    try {
      const res = await api.get(`/api/certificates/verify/${certificateId}`);
      setResult(res.data);
    } catch (err) {
      setResult(null);
      setError(err.response?.data?.error || 'Unable to verify this certificate.');
    } finally {
      setLoading(false);
    }
  }, [certificateId]);

  useEffect(() => {
    fetchVerification();
  }, [fetchVerification]);

  const certificate = useMemo(() => result?.certificate || null, [result]);
  const isValid = Boolean(result?.valid && certificate);

  return (
    <div className="mx-auto max-w-3xl py-8 sm:py-12">
      <div className="overflow-hidden rounded-3xl border border-indigo-100 bg-white shadow-xl shadow-indigo-200/40">
        <div className="bg-gradient-to-br from-indigo-50 via-white to-slate-50 px-6 py-10 sm:px-10">
          <p className="text-center text-xs font-semibold uppercase tracking-[0.28em] text-indigo-500">SGF Verification</p>
          <h1 className="mt-3 text-center font-serif text-3xl font-semibold text-slate-900 sm:text-4xl">Certificate Verification</h1>

          <div className="mx-auto mt-8 max-w-xl rounded-2xl border border-slate-200/80 bg-white/90 px-5 py-6 shadow-sm">
            {loading ? (
              <div className="space-y-4">
                <div className="mx-auto h-14 w-14 animate-pulse rounded-full bg-slate-200" />
                <div className="mx-auto h-4 w-44 animate-pulse rounded bg-slate-200" />
                <div className="mx-auto h-3 w-64 animate-pulse rounded bg-slate-100" />
              </div>
            ) : (
              <>
                <StatusIcon valid={isValid} />
                <h2 className={`mt-4 text-center text-xl font-semibold ${isValid ? 'text-emerald-700' : 'text-rose-700'}`}>
                  {isValid ? 'Certificate is valid' : 'Certificate is not valid'}
                </h2>
                <p className="mt-2 text-center text-sm text-slate-600">
                  {isValid
                    ? 'This certificate has been issued and verified by Skill Growth Foundation.'
                    : error || 'We could not validate this certificate record.'}
                </p>

                {isValid && (
                  <div className="mt-6 grid gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm sm:grid-cols-2">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Learner</p>
                      <p className="mt-1 font-semibold text-slate-900">{certificate.learnerName}</p>
                    </div>
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Issued</p>
                      <p className="mt-1 font-semibold text-slate-900">{formatDate(certificate.issuedAt)}</p>
                    </div>
                    <div className="sm:col-span-2">
                      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Course</p>
                      <p className="mt-1 font-semibold text-slate-900">{certificate.courseTitle}</p>
                    </div>
                    <div className="sm:col-span-2">
                      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Instructor</p>
                      <p className="mt-1 font-semibold text-slate-900">{certificate.instructorName}</p>
                    </div>
                    <div className="sm:col-span-2">
                      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Certificate ID</p>
                      <p className="mt-1 font-mono text-xs font-semibold text-slate-700">{certificate.id}</p>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        <div className="border-t border-slate-100 bg-white px-6 py-4 text-center">
          <Link to="/" className="text-sm font-medium text-indigo-600 transition-colors hover:text-indigo-700">
            Back to homepage
          </Link>
        </div>
      </div>
    </div>
  );
}

