import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api.js';

function formatDate(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  return d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}

async function downloadCertificatePdf(apiClient, courseId, courseTitle) {
  const res = await apiClient.get(`/api/certificates/course/${courseId}/download`, {
    responseType: 'blob',
  });
  const blob = new Blob([res.data], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${(courseTitle || 'Certificate').replace(/[^a-z0-9-_]/gi, '_').slice(0, 60)}_certificate.pdf`;
  a.click();
  URL.revokeObjectURL(url);
}

export default function StudentDashboard() {
  const [enrollments, setEnrollments] = useState([]);
  const [certificates, setCertificates] = useState([]);
  const [loadingEnrollments, setLoadingEnrollments] = useState(true);
  const [loadingCertificates, setLoadingCertificates] = useState(true);
  const [errorEnrollments, setErrorEnrollments] = useState(null);
  const [errorCertificates, setErrorCertificates] = useState(null);
  const [downloadingId, setDownloadingId] = useState(null);
  const [downloadErrorId, setDownloadErrorId] = useState(null);

  const fetchEnrollments = useCallback(async () => {
    setLoadingEnrollments(true);
    setErrorEnrollments(null);
    try {
      const res = await api.get('/api/enrollments/my-courses');
      setEnrollments(Array.isArray(res.data?.enrollments) ? res.data.enrollments : []);
    } catch (err) {
      setErrorEnrollments(err.response?.data?.error || err.message || 'Failed to load courses');
      setEnrollments([]);
    } finally {
      setLoadingEnrollments(false);
    }
  }, []);

  const fetchCertificates = useCallback(async () => {
    setLoadingCertificates(true);
    setErrorCertificates(null);
    try {
      const res = await api.get('/api/certificates/my-certificates');
      setCertificates(Array.isArray(res.data?.certificates) ? res.data.certificates : []);
    } catch (err) {
      setErrorCertificates(err.response?.data?.error || err.message || 'Failed to load certificates');
      setCertificates([]);
    } finally {
      setLoadingCertificates(false);
    }
  }, []);

  useEffect(() => {
    fetchEnrollments();
    fetchCertificates();
  }, [fetchEnrollments, fetchCertificates]);

  const handleDownloadCertificate = async (courseId, courseTitle) => {
    if (!courseId || downloadingId) return;
    setDownloadingId(courseId);
    setDownloadErrorId(null);
    try {
      await downloadCertificatePdf(api, courseId, courseTitle);
    } catch (err) {
      console.error('Download failed:', err);
      setDownloadErrorId(courseId);
    } finally {
      setDownloadingId(null);
    }
  };

  const loading = loadingEnrollments || loadingCertificates;

  return (
    <div className="space-y-8">
      <header>
        <h2 className="text-xl font-semibold text-slate-900">Student dashboard</h2>
        <p className="text-sm text-slate-600 mt-0.5">
          Your enrolled courses and certificates.
        </p>
      </header>

      {/* Enrolled courses */}
      <section>
        <h3 className="text-base font-semibold text-slate-800 mb-4">My courses</h3>
        {loadingEnrollments ? (
          <div className="flex min-h-[120px] items-center justify-center rounded-xl border border-slate-200 bg-slate-50/80">
            <p className="text-sm text-slate-500">Loading courses…</p>
          </div>
        ) : errorEnrollments ? (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-red-800">
            <p className="text-sm font-medium">Could not load courses</p>
            <p className="text-xs mt-1">{errorEnrollments}</p>
          </div>
        ) : enrollments.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-8 text-center">
            <p className="text-slate-600 font-medium">No enrolled courses</p>
            <p className="text-sm text-slate-500 mt-1">Enroll in a course from the Courses page to see it here.</p>
            <Link
              to="/courses"
              className="mt-4 inline-block rounded-lg bg-slate-800 px-4 py-2 text-sm font-medium text-white transition-colors duration-200 hover:bg-slate-700"
            >
              Browse courses
            </Link>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {enrollments.map((enrollment) => {
              const course = enrollment.course || {};
              const courseId = course._id;
              const progress = enrollment.progress != null ? Math.round(Number(enrollment.progress)) : 0;
              const completed = Boolean(enrollment.completed);
              return (
                <div
                  key={enrollment._id}
                  className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden transition-shadow duration-200 hover:shadow-md"
                >
                  <div className="aspect-video bg-slate-200 relative">
                    {course.thumbnail ? (
                      <img
                        src={course.thumbnail}
                        alt=""
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="h-full w-full flex items-center justify-center text-slate-400 text-sm">
                        No image
                      </div>
                    )}
                    {completed && (
                      <span className="absolute top-2 right-2 rounded-full bg-emerald-600 px-2 py-0.5 text-xs font-medium text-white">
                        Completed
                      </span>
                    )}
                  </div>
                  <div className="p-4">
                    <h4 className="font-semibold text-slate-900 line-clamp-2">{course.title || 'Untitled course'}</h4>
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <div className="flex justify-between text-xs text-slate-500 mb-1">
                          <span>Progress</span>
                          <span>{progress}%</span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-emerald-500 transition-all"
                            style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
                          />
                        </div>
                      </div>
                    </div>
                    <Link
                      to={`/learning/${courseId}`}
                      className="mt-4 block w-full rounded-lg bg-slate-800 py-2 text-center text-sm font-medium text-white transition-colors duration-200 hover:bg-slate-700"
                    >
                      Continue learning
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Certificates */}
      <section>
        <h3 className="text-base font-semibold text-slate-800 mb-4">My certificates</h3>
        {loadingCertificates ? (
          <div className="flex min-h-[100px] items-center justify-center rounded-xl border border-slate-200 bg-slate-50/80">
            <p className="text-sm text-slate-500">Loading certificates…</p>
          </div>
        ) : errorCertificates ? (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-red-800">
            <p className="text-sm font-medium">Could not load certificates</p>
            <p className="text-xs mt-1">{errorCertificates}</p>
          </div>
        ) : certificates.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-8 text-center">
            <p className="text-slate-600 font-medium">No certificates yet</p>
            <p className="text-sm text-slate-500 mt-1">Complete a course to earn a certificate.</p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {certificates.map((cert) => {
              const course = cert.course || {};
              const courseId = course._id;
              const title = course.title || 'Course';
              const issuedAt = cert.issuedAt;
              const isDownloading = downloadingId === courseId;
              return (
                <div
                  key={cert._id}
                  className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm flex flex-col transition-shadow duration-200 hover:shadow-md"
                >
                  <div className="flex items-center gap-3 mb-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-700">
                      <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 20 20" aria-hidden>
                        <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    </div>
                    <div className="min-w-0 flex-1">
                      <h4 className="font-semibold text-slate-900 line-clamp-2">{title}</h4>
                      <p className="text-xs text-slate-500 mt-0.5">Issued {formatDate(issuedAt)}</p>
                    </div>
                  </div>
                  {downloadErrorId === courseId && (
                    <p className="text-sm text-red-600 mt-2">Download failed. Try again.</p>
                  )}
                  <div className="mt-auto flex gap-2">
                    <button
                      type="button"
                      onClick={() => handleDownloadCertificate(courseId, title)}
                      disabled={isDownloading}
                      className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition-colors duration-200 hover:bg-slate-50 disabled:opacity-50 disabled:pointer-events-none"
                    >
                      {isDownloading ? 'Downloading…' : 'Download PDF'}
                    </button>
                    {downloadErrorId === courseId && (
                      <button
                        type="button"
                        onClick={() => handleDownloadCertificate(courseId, title)}
                        className="rounded-lg bg-slate-100 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-200"
                      >
                        Retry
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

    </div>
  );
}
