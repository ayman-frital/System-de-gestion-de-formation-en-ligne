import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { api } from '../services/api.js';
import { useToast } from '../context/ToastContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { FailedLoadBlock, PermissionDeniedBlock } from '../components/RequestErrorAlert.jsx';
import { getPermissionOrApiMessage, normalizeLoadError } from '../utils/apiErrors.js';

function ChevronLeftIcon({ className = 'h-5 w-5' }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
    </svg>
  );
}

export default function CertificatePage() {
  const { courseId } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { user } = useAuth();
  const [certificate, setCertificate] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [downloading, setDownloading] = useState(false);

  const fetchCertificate = useCallback(async () => {
    if (!courseId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await api.get(`/api/certificates/course/${courseId}`);
      setCertificate(res.data);
    } catch (err) {
      if (err.response?.status === 404) {
        setError({ notFound: true, message: 'Complete the course to earn your certificate.' });
      } else {
        setError(normalizeLoadError(err, 'Could not load certificate.'));
      }
      setCertificate(null);
    } finally {
      setLoading(false);
    }
  }, [courseId]);

  useEffect(() => {
    fetchCertificate();
  }, [fetchCertificate]);

  const handleDownload = async () => {
    if (!courseId || downloading) return;
    setDownloading(true);
    try {
      const res = await api.get(`/api/certificates/course/${courseId}/download`, { responseType: 'blob' });
      const blob = new Blob([res.data], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      const title = certificate?.course?.title || 'Certificate';
      a.download = `${title.replace(/[^a-z0-9-_]/gi, '_').slice(0, 60)}_certificate.pdf`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success('Certificate downloaded!');
    } catch (err) {
      toast.error(
        err.response?.status === 404
          ? 'Certificate not found.'
          : getPermissionOrApiMessage(err, 'Download failed. Try again.')
      );
    } finally {
      setDownloading(false);
    }
  };

  const handlePreview = async () => {
    if (!courseId || downloading) return;
    setDownloading(true);
    try {
      const res = await api.get(`/api/certificates/course/${courseId}/download`, { responseType: 'blob' });
      const blob = new Blob([res.data], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      window.open(url, '_blank', 'noopener');
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (_) {}
    setDownloading(false);
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-lg py-12">
        <div className="animate-pulse space-y-6">
          <div className="h-8 w-48 bg-slate-200 rounded" />
          <div className="rounded-2xl bg-slate-200 h-64 w-full" />
          <div className="h-10 w-full bg-slate-100 rounded-xl" />
        </div>
      </div>
    );
  }

  if (error && !certificate) {
    if (error.notFound) {
      return (
        <div className="mx-auto max-w-lg py-8">
          <Link to={`/learning/${courseId}`} className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-600 transition-colors mb-6">
            <ChevronLeftIcon className="h-4 w-4" />
            Back to course
          </Link>
          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-8 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-amber-100 text-amber-600 mb-4">
              <svg className="h-7 w-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <h2 className="text-lg font-semibold text-slate-900">Certificate not ready</h2>
            <p className="mt-2 text-sm text-slate-600">{error.message}</p>
            <button
              type="button"
              onClick={() => navigate(`/learning/${courseId}`)}
              className="mt-6 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-indigo-700"
            >
              Back to course
            </button>
          </div>
        </div>
      );
    }
    return (
      <div className="mx-auto max-w-lg py-8">
        <Link to={`/learning/${courseId}`} className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-600 transition-colors mb-6">
          <ChevronLeftIcon className="h-4 w-4" />
          Back to course
        </Link>
        {error.permission ? (
          <PermissionDeniedBlock message={error.message} onRetry={fetchCertificate} />
        ) : (
          <FailedLoadBlock title="Could not load certificate" message={error.message} onRetry={fetchCertificate} />
        )}
      </div>
    );
  }

  const course = certificate?.course || {};
  const issuedAt = certificate?.issuedAt;
  const issuedDate = issuedAt
    ? new Date(issuedAt).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })
    : new Date().toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });
  const studentName = user?.name?.trim() || 'Learner Name';
  const instructorName = course?.instructor?.name || 'Course Instructor';
  const certificateNumber = certificate?._id ? `SGF-${String(certificate._id).slice(-8).toUpperCase()}` : 'SGF-DRAFT';

  return (
    <div className="mx-auto max-w-6xl py-8 print:max-w-none print:py-0">
      <Link to={`/learning/${courseId}`} className="mb-8 inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 transition-colors hover:text-indigo-600 print:hidden">
        <ChevronLeftIcon className="h-4 w-4" />
        Back to course
      </Link>

      <div className="overflow-hidden rounded-3xl border border-indigo-100 bg-white shadow-2xl shadow-indigo-200/40 print:rounded-none print:border-none print:shadow-none">
        <div className="relative isolate min-h-[620px] bg-gradient-to-br from-indigo-50 via-white to-slate-100 px-6 py-8 sm:px-12 sm:py-12 print:min-h-0 print:bg-white">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,_rgba(99,102,241,0.12),_transparent_45%),radial-gradient(circle_at_bottom,_rgba(14,116,144,0.08),_transparent_40%)]" />
          <div className="pointer-events-none absolute inset-4 rounded-[30px] border-2 border-indigo-200/90 sm:inset-6 print:inset-3" />
          <div className="pointer-events-none absolute inset-7 rounded-[24px] border border-indigo-300/40 sm:inset-10 print:inset-7" />

          <header className="relative flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-600 text-sm font-black tracking-wider text-white shadow-lg shadow-indigo-500/35">
                SGF
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.28em] text-indigo-500">Learning Platform</p>
                <p className="text-base font-semibold text-slate-800">Skill Growth Foundation</p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-slate-500">Certificate ID</p>
              <p className="mt-1 text-xs font-semibold text-slate-700">{certificateNumber}</p>
            </div>
          </header>

          <main className="relative mx-auto mt-10 max-w-4xl text-center sm:mt-14">
            <p className="text-xs font-semibold uppercase tracking-[0.34em] text-indigo-500">Official Credential</p>
            <h1 className="mt-4 font-serif text-4xl font-semibold tracking-tight text-slate-900 sm:text-5xl">
              Certificate of Completion
            </h1>

            <p className="mt-8 text-sm uppercase tracking-[0.32em] text-slate-500">Presented to</p>
            <h2 className="mt-3 font-serif text-4xl font-bold text-indigo-700 sm:text-5xl">{studentName}</h2>
            <div className="mx-auto mt-4 h-px w-64 bg-gradient-to-r from-transparent via-indigo-300 to-transparent" />

            <p className="mt-8 text-base text-slate-700">for successfully completing the course</p>
            <h3 className="mt-3 px-4 font-serif text-2xl font-semibold italic text-slate-900 sm:text-3xl">
              {course.title || 'Course Title'}
            </h3>
            <p className="mx-auto mt-6 max-w-2xl text-sm leading-relaxed text-slate-600">
              {course.description ||
                'This certificate is awarded in recognition of commitment, consistency, and demonstrated proficiency throughout the learning program.'}
            </p>
          </main>

          <footer className="relative mt-12 grid gap-8 border-t border-indigo-100 pt-8 sm:mt-14 sm:grid-cols-2 sm:gap-12">
            <div className="text-center sm:text-left">
              <p className="text-xs font-semibold uppercase tracking-[0.28em] text-slate-500">Date Issued</p>
              <p className="mt-2 font-serif text-xl font-semibold text-slate-800">{issuedDate}</p>
            </div>
            <div className="text-center sm:text-left">
              <p className="text-xs font-semibold uppercase tracking-[0.28em] text-slate-500">Authorized Signature</p>
              <div className="mt-3 border-b border-slate-400/70 pb-2">
                <p className="font-serif text-2xl italic text-slate-700">Signature</p>
              </div>
              <p className="mt-2 text-sm font-semibold text-slate-900">{instructorName}</p>
              <p className="text-xs text-slate-500">Lead Instructor</p>
            </div>
          </footer>

          <div className="absolute bottom-8 right-8 hidden h-24 w-24 items-center justify-center rounded-full border-4 border-indigo-300/80 bg-white/90 text-center shadow-lg shadow-indigo-300/40 sm:flex print:flex">
            <div>
              <p className="text-[9px] font-semibold uppercase tracking-[0.2em] text-indigo-500">Verified</p>
              <p className="mt-1 text-xs font-bold text-indigo-700">SGF Seal</p>
            </div>
          </div>
        </div>
        <div className="flex flex-col gap-3 border-t border-slate-100 px-6 py-5 sm:flex-row print:hidden">
          <button
            type="button"
            onClick={handleDownload}
            disabled={downloading}
            className="flex-1 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-70 transition-colors inline-flex items-center justify-center gap-2"
          >
            {downloading ? (
              <>
                <svg className="h-4 w-4 animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg>
                Downloading…
              </>
            ) : (
              <>
                <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                Download certificate
              </>
            )}
          </button>
          <button
            type="button"
            onClick={handlePreview}
            disabled={downloading}
            className="rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
          >
            Preview in new tab
          </button>
        </div>
      </div>

      <p className="mt-4 text-center text-xs text-slate-500 print:hidden">Save or print your certificate to share your achievement.</p>
    </div>
  );
}
