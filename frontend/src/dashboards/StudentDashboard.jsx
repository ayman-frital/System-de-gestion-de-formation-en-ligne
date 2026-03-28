import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api.js';
import CourseThumbnail from '../components/CourseThumbnail.jsx';
import PageHero from '../components/PageHero.jsx';
import { DashboardLoadError } from '../components/RequestErrorAlert.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { StudentAchievementBadges } from '../components/profile/profileShared.jsx';
import { getPermissionOrApiMessage, normalizeLoadError } from '../utils/apiErrors.js';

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
  const toast = useToast();
  const [enrollments, setEnrollments] = useState([]);
  const [certificates, setCertificates] = useState([]);
  const [loadingEnrollments, setLoadingEnrollments] = useState(true);
  const [loadingCertificates, setLoadingCertificates] = useState(true);
  const [loadingStats, setLoadingStats] = useState(true);
  const [errorEnrollments, setErrorEnrollments] = useState(null);
  const [errorCertificates, setErrorCertificates] = useState(null);
  const [stats, setStats] = useState(null);
  const [downloadingId, setDownloadingId] = useState(null);
  const [downloadErrorId, setDownloadErrorId] = useState(null);

  const fetchEnrollments = useCallback(async () => {
    setLoadingEnrollments(true);
    setErrorEnrollments(null);
    try {
      const res = await api.get('/api/enrollments/my-courses');
      setEnrollments(Array.isArray(res.data?.enrollments) ? res.data.enrollments : []);
    } catch (err) {
      setErrorEnrollments(normalizeLoadError(err, 'Failed to load courses'));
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
      setErrorCertificates(normalizeLoadError(err, 'Failed to load certificates'));
      setCertificates([]);
    } finally {
      setLoadingCertificates(false);
    }
  }, []);

  const fetchProfileStats = useCallback(async () => {
    setLoadingStats(true);
    try {
      const res = await api.get('/api/users/profile');
      setStats(res.data?.stats ?? null);
    } catch {
      setStats(null);
    } finally {
      setLoadingStats(false);
    }
  }, []);

  useEffect(() => {
    fetchEnrollments();
    fetchCertificates();
    fetchProfileStats();
  }, [fetchEnrollments, fetchCertificates, fetchProfileStats]);

  const handleDownloadCertificate = async (courseId, courseTitle) => {
    if (!courseId || downloadingId) return;
    setDownloadingId(courseId);
    setDownloadErrorId(null);
    try {
      await downloadCertificatePdf(api, courseId, courseTitle);
      toast.success('Certificate downloaded!');
    } catch (err) {
      console.error('Download failed:', err);
      setDownloadErrorId(courseId);
      toast.error(getPermissionOrApiMessage(err, 'Download failed. Try again.'));
    } finally {
      setDownloadingId(null);
    }
  };

  const loading = loadingEnrollments || loadingCertificates;

  const resumeEnrollment = enrollments.length > 0 ? enrollments[0] : null;
  const otherEnrollments = resumeEnrollment ? enrollments.slice(1) : enrollments;

  return (
    <div className="page-section space-y-6">
      <PageHero
        variant="compact"
        overlayVariant="indigo"
        align="left"
        className="rounded-3xl shadow-none"
        title="My learning"
        subtitle="Continue your courses and access certificates."
      />

      {resumeEnrollment && !loadingEnrollments && (
        <section className="section-block">
          <h3 className="mb-3 text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">
            Resume where you left off
          </h3>
          <div className="surface-elevated border-2 border-indigo-100 bg-gradient-to-br from-indigo-50/90 to-white p-5 sm:p-6">
            <div className="flex flex-col sm:flex-row sm:items-center gap-4">
              <div className="aspect-video w-full sm:w-48 rounded-xl overflow-hidden bg-slate-200 shrink-0">
                <CourseThumbnail course={resumeEnrollment.course} imgClassName="h-full w-full object-cover" />
              </div>
              <div className="min-w-0 flex-1">
                <h4 className="font-semibold text-slate-900">{resumeEnrollment.course?.title || 'Course'}</h4>
                <div className="mt-2 flex items-center gap-2 text-sm text-slate-600">
                  <span>Progress: {Math.round(Number(resumeEnrollment.progress) || 0)}%</span>
                  {resumeEnrollment.completed && (
                    <span className="badge-success">Completed</span>
                  )}
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Link to={`/learning/${resumeEnrollment.course?._id}`} className="btn-primary btn-sm gap-2">
                    <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clipRule="evenodd" /></svg>
                    Continue learning
                  </Link>
                  {resumeEnrollment.completed && (
                    <Link
                      to={`/learning/${resumeEnrollment.course?._id}/certificate`}
                      className="btn-secondary btn-sm gap-2 font-medium"
                    >
                      View certificate
                    </Link>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {!loadingStats && stats ? <StudentAchievementBadges stats={stats} /> : null}

      {/* Enrolled courses */}
      <section className="section-block">
        <h3 className="section-heading">
          {resumeEnrollment ? 'All my courses' : 'My courses'}
        </h3>
        {loadingEnrollments ? (
          <div className="state-loading min-h-[128px]">
            <p>Loading courses…</p>
          </div>
        ) : errorEnrollments ? (
          <DashboardLoadError
            error={errorEnrollments}
            failedTitle="Could not load courses"
            onRetry={fetchEnrollments}
          />
        ) : enrollments.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon mb-4 rounded-full">
              <svg className="h-7 w-7" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" /></svg>
            </div>
            <p className="font-semibold text-slate-900">No courses yet</p>
            <p className="mt-1 text-sm text-slate-500">Browse the catalog and enroll to start learning.</p>
            <Link to="/courses" className="btn-primary mt-6 inline-flex">
              Browse courses
            </Link>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {(otherEnrollments.length ? otherEnrollments : enrollments).map((enrollment) => {
              const course = enrollment.course || {};
              const courseId = course._id;
              const progress = enrollment.progress != null ? Math.round(Number(enrollment.progress)) : 0;
              const completed = Boolean(enrollment.completed);
              return (
                <div key={enrollment._id} className="surface-interactive overflow-hidden">
                  <div className="aspect-video bg-slate-200 relative">
                    <CourseThumbnail course={course} imgClassName="h-full w-full object-cover" />
                    {completed && (
                      <span className="badge-published absolute top-2 right-2">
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
                    <Link to={`/learning/${courseId}`} className="btn-dark mt-4 block w-full py-2.5 text-center text-sm">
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
      <section className="section-block">
        <h3 className="section-heading">My certificates</h3>
        {loadingCertificates ? (
          <div className="state-loading min-h-[100px]">
            <p>Loading certificates…</p>
          </div>
        ) : errorCertificates ? (
          <DashboardLoadError
            error={errorCertificates}
            failedTitle="Could not load certificates"
            onRetry={fetchCertificates}
          />
        ) : certificates.length === 0 ? (
          <div className="surface-muted px-8 py-10 text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-amber-100 text-amber-700 ring-1 ring-amber-200/80">
              <svg className="h-6 w-6" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" /></svg>
            </div>
            <p className="font-semibold text-slate-900">No certificates yet</p>
            <p className="mt-1 text-sm text-slate-500">Finish a course to get your certificate.</p>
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
                <div key={cert._id} className="surface-interactive flex flex-col p-4">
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
                      className="btn-secondary btn-sm disabled:opacity-50"
                    >
                      {isDownloading ? 'Downloading…' : 'Download PDF'}
                    </button>
                    {downloadErrorId === courseId && (
                      <button
                        type="button"
                        onClick={() => handleDownloadCertificate(courseId, title)}
                        className="btn-ghost btn-sm bg-slate-100 hover:bg-slate-200"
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
