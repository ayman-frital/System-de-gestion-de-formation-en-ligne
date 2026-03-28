import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../services/api.js';
import PageHero from '../components/PageHero.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const SUBJECT_MAX = 160;
const BODY_MAX = 4000;
const CONTACT_DRAFT_KEY = 'sgf_contact_draft';

export default function ContactUs() {
  const toast = useToast();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(CONTACT_DRAFT_KEY);
      if (!raw) return;
      const draft = JSON.parse(raw);
      if (draft?.subject) setSubject(String(draft.subject));
      if (draft?.body) setBody(String(draft.body));
    } catch (_) {}
  }, []);

  useEffect(() => {
    try {
      if (!subject.trim() && !body.trim()) {
        sessionStorage.removeItem(CONTACT_DRAFT_KEY);
        return;
      }
      sessionStorage.setItem(CONTACT_DRAFT_KEY, JSON.stringify({ subject, body }));
    } catch (_) {}
  }, [subject, body]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmedSubject = subject.trim();
    const trimmedBody = body.trim();

    if (!trimmedSubject) {
      setError('Please add a subject.');
      return;
    }
    if (!trimmedBody) {
      setError('Please write your message.');
      return;
    }
    if (trimmedSubject.length > SUBJECT_MAX) {
      setError(`Subject must be at most ${SUBJECT_MAX} characters.`);
      return;
    }
    if (trimmedBody.length > BODY_MAX) {
      setError(`Message must be at most ${BODY_MAX} characters.`);
      return;
    }

    if (!user) {
      try {
        sessionStorage.setItem(
          CONTACT_DRAFT_KEY,
          JSON.stringify({ subject: trimmedSubject, body: trimmedBody })
        );
      } catch (_) {}
      toast.info('Please login first. Your draft is saved.');
      navigate('/login', { state: { from: '/contact-us' } });
      return;
    }

    setError('');
    setSending(true);
    try {
      await api.post('/api/contact', {
        subject: trimmedSubject,
        body: trimmedBody,
      });
      setSubject('');
      setBody('');
      try {
        sessionStorage.removeItem(CONTACT_DRAFT_KEY);
      } catch (_) {}
      toast.success('Message sent to admin.');
    } catch (err) {
      setError(err?.response?.data?.error || 'Could not send your message.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHero
        variant="large"
        overlayVariant="indigo"
        className="rounded-none shadow-none"
        title="Contact us"
        subtitle="Send your question or issue directly to the admin team."
      />

      {!user && (
        <div className="mx-auto w-full max-w-3xl rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 sm:px-5">
          You need to login to send a message. Your draft is automatically saved.
        </div>
      )}

      <div className="mx-auto w-full max-w-3xl rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm sm:p-6">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="label-field">Subject</label>
            <input
              type="text"
              className="input-field px-4 py-3"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              maxLength={SUBJECT_MAX}
              placeholder="What do you need help with?"
            />
            <p className="mt-1 text-xs text-slate-500">
              {subject.trim().length}/{SUBJECT_MAX}
            </p>
          </div>

          <div>
            <label className="label-field">Message</label>
            <textarea
              className="input-field min-h-[180px] px-4 py-3"
              value={body}
              onChange={(e) => setBody(e.target.value)}
              maxLength={BODY_MAX}
              placeholder="Describe your issue or request..."
            />
            <p className="mt-1 text-xs text-slate-500">
              {body.trim().length}/{BODY_MAX}
            </p>
          </div>

          {error && <p className="text-sm text-rose-600">{error}</p>}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={sending}
              className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {sending ? 'Sending…' : 'Send to admin'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
