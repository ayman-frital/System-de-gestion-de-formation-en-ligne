import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { api } from '../services/api.js';
import { useToast } from '../context/ToastContext.jsx';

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
        setError('Complete the course to earn your certificate.');
      } else {
        setError(err.response?.data?.error || err.message || 'Could not load certificate.');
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
      toast.error(err.response?.status === 404 ? 'Certificate not found.' : 'Download failed. Try again.');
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
          <p className="mt-2 text-sm text-slate-600">{error}</p>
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

  const course = certificate?.course || {};
  const issuedAt = certificate?.issuedAt;

  return (
    <div className="mx-auto max-w-lg py-8">
      <Link to={`/learning/${courseId}`} className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-600 transition-colors mb-8">
        <ChevronLeftIcon className="h-4 w-4" />
        Back to course
      </Link>

      <div className="rounded-2xl border-2 border-emerald-200 bg-white shadow-lg overflow-hidden">
        <div className="bg-gradient-to-br from-emerald-50 to-white px-6 py-8 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 mb-4">
            <svg className="h-8 w-8" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
            </svg>
          </div>
          <h1 className="text-xl font-bold text-slate-900">Certificate of completion</h1>
          <p className="mt-2 text-lg font-semibold text-indigo-600">{course.title || 'Course'}</p>
          {issuedAt && (
            <p className="mt-1 text-sm text-slate-500">Issued {new Date(issuedAt).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })}</p>
          )}
        </div>
        <div className="px-6 py-5 border-t border-slate-100 flex flex-col sm:flex-row gap-3">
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

      <p className="mt-4 text-center text-xs text-slate-500">Save or print your certificate to share your achievement.</p>
    </div>
  );
}
