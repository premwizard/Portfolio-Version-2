import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { toast, ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { supabase, isSupabaseReachable, markSupabaseNetworkError } from '../lib/supabase';
import { sanitizeSingleLine, sanitizeMultiline, sanitizeLinkedinUrl } from '../utils/sanitize';

const REVIEW_COOLDOWN_KEY = 'portfolio_last_review_ts';
const REVIEW_COOLDOWN_MS = 60 * 1000;

const Review = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    name: '',
    role: '',
    company: '',
    feedback: '',
    linkedin: ''
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    if (!supabase || !isSupabaseReachable()) {
      toast.error('Review submission service is currently unavailable. Please try again later.');
      return;
    }

    try {
      const lastTs = Number(localStorage.getItem(REVIEW_COOLDOWN_KEY) || 0);
      if (lastTs && Date.now() - lastTs < REVIEW_COOLDOWN_MS) {
        toast.info('Please wait a minute before submitting another review.');
        return;
      }
    } catch {
      // Ignore storage access restrictions
    }

    const name = sanitizeSingleLine(formData.name, 80);
    const role = sanitizeSingleLine(formData.role, 80);
    const company = sanitizeSingleLine(formData.company, 80);
    const feedback = sanitizeMultiline(formData.feedback, 1200);
    const rawLinkedin = formData.linkedin.trim();
    const linkedin = rawLinkedin ? sanitizeLinkedinUrl(rawLinkedin) : '';

    if (name.length < 2) {
      toast.error('Please enter your name (at least 2 characters).');
      return;
    }
    if (role.length < 2) {
      toast.error('Please enter your role or designation.');
      return;
    }
    if (feedback.length < 10) {
      toast.error('Please share at least 10 characters of feedback.');
      return;
    }
    if (rawLinkedin && !linkedin) {
      toast.error('Please enter a valid LinkedIn profile URL or handle.');
      return;
    }

    setIsSubmitting(true);

    try {
      const { error } = await supabase.from('testimonials').insert([{
        name,
        role,
        company,
        feedback,
        linkedin,
        rating: 5,
        status: 'pending'
      }]);

      if (error) {
        markSupabaseNetworkError(error);
        throw error;
      }

      try {
        localStorage.setItem(REVIEW_COOLDOWN_KEY, String(Date.now()));
      } catch {
        // Ignore storage errors
      }

      toast.success('Thank you! Your testimonial has been submitted and is pending review.');
      setFormData({ name: '', role: '', company: '', feedback: '', linkedin: '' });
      setTimeout(() => {
        navigate('/');
      }, 3000);
    } catch (error) {
      markSupabaseNetworkError(error);
      toast.error('Something went wrong while submitting. Please try again later.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--tx)] flex items-center justify-center p-4">
      <div className="absolute inset-0 z-0">
        <div className="noise-bg"></div>
      </div>

      <div className="relative z-10 w-full max-w-3xl">
        <button
          onClick={() => navigate('/')}
          className="mb-8 px-4 py-2 rounded-lg bg-[var(--surf)] border border-[var(--border2)] hover:bg-[var(--surf2)] transition-colors text-sm font-medium text-[var(--acc)]"
        >
          ← Back to Portfolio
        </button>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="p-8 md:p-12 rounded-3xl border border-[var(--border2)] backdrop-blur-md bg-[var(--surf)]/90 shadow-2xl"
        >
          <div className="text-center mb-10">
            <h1 className="text-3xl md:text-4xl font-bold mb-3 text-[var(--acc)]">Share Your Experience</h1>
            <p className="text-[var(--txs)] text-sm md:text-base">Your feedback means the world to me and helps others know what to expect.</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label htmlFor="name" className="text-sm font-medium text-[var(--txs)]">Name *</label>
                <input
                  type="text"
                  id="name"
                  name="name"
                  required
                  maxLength={80}
                  value={formData.name}
                  onChange={handleChange}
                  placeholder="Rahul Sharma"
                  className="w-full px-4 py-3 rounded-lg bg-[var(--bg)]/60 border border-[var(--border2)] focus:border-[var(--acc)] focus:outline-none focus:ring-1 focus:ring-[var(--acc)] transition-colors"
                />
              </div>
              <div className="space-y-2">
                <label htmlFor="role" className="text-sm font-medium text-[var(--txs)]">Role/Designation *</label>
                <input
                  type="text"
                  id="role"
                  name="role"
                  required
                  maxLength={80}
                  value={formData.role}
                  onChange={handleChange}
                  placeholder="Senior Frontend Developer"
                  className="w-full px-4 py-3 rounded-lg bg-[var(--bg)]/60 border border-[var(--border2)] focus:border-[var(--acc)] focus:outline-none focus:ring-1 focus:ring-[var(--acc)] transition-colors"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label htmlFor="company" className="text-sm font-medium text-[var(--txs)]">Company/Organization (optional)</label>
                <input
                  type="text"
                  id="company"
                  name="company"
                  maxLength={80}
                  value={formData.company}
                  onChange={handleChange}
                  placeholder="Google"
                  className="w-full px-4 py-3 rounded-lg bg-[var(--bg)]/60 border border-[var(--border2)] focus:border-[var(--acc)] focus:outline-none focus:ring-1 focus:ring-[var(--acc)] transition-colors"
                />
              </div>
              <div className="space-y-2">
                <label htmlFor="linkedin" className="text-sm font-medium text-[var(--txs)]">LinkedIn/Profile Link (optional)</label>
                <input
                  type="text"
                  id="linkedin"
                  name="linkedin"
                  maxLength={200}
                  value={formData.linkedin}
                  onChange={handleChange}
                  placeholder="linkedin.com/in/yourname"
                  className="w-full px-4 py-3 rounded-lg bg-[var(--bg)]/60 border border-[var(--border2)] focus:border-[var(--acc)] focus:outline-none focus:ring-1 focus:ring-[var(--acc)] transition-colors"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label htmlFor="feedback" className="text-sm font-medium text-[var(--txs)]">Feedback/Testimonial *</label>
              <textarea
                id="feedback"
                name="feedback"
                required
                rows="4"
                maxLength={1200}
                value={formData.feedback}
                onChange={handleChange}
                placeholder="Share your experience (2-5 sentences)..."
                className="w-full px-4 py-3 rounded-lg bg-[var(--bg)]/60 border border-[var(--border2)] focus:border-[var(--acc)] focus:outline-none focus:ring-1 focus:ring-[var(--acc)] transition-colors resize-y"
              ></textarea>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-4 rounded-lg font-bold bg-[var(--acc)] text-[var(--tx-on-acc)] transition-all hover:scale-[1.02] disabled:opacity-70 disabled:hover:scale-100 mt-6"
            >
              {isSubmitting ? 'Submitting...' : 'Submit Review'}
            </button>
          </form>
        </motion.div>
      </div>
      <ToastContainer theme="dark" position="bottom-right" />
    </div>
  );
};

export default Review;
