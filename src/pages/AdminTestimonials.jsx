import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { toast, ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { supabase, isSupabaseReachable, markSupabaseNetworkError } from '../lib/supabase';
import { getVisitorCount } from '../utils/visitorCounter';
import { FiCheck, FiX, FiTrash2, FiSearch, FiRefreshCw } from 'react-icons/fi';

const AdminTestimonials = () => {
  const navigate = useNavigate();
  const [testimonials, setTestimonials] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('pending');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('newest');
  const [visitorCount, setVisitorCount] = useState(null);

  const fetchTestimonials = async () => {
    if (!supabase || !isSupabaseReachable()) {
      setIsLoading(false);
      toast.error('Database is currently unreachable.');
      return;
    }
    try {
      setIsLoading(true);
      const { data, error } = await supabase
        .from('testimonials')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        markSupabaseNetworkError(error);
        throw error;
      }
      setTestimonials(Array.isArray(data) ? data : []);

      const visits = await getVisitorCount();
      if (visits !== null) {
        setVisitorCount(visits);
      }
    } catch (error) {
      markSupabaseNetworkError(error);
      toast.error('Failed to load testimonials');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchTestimonials();
  }, []);

  const handleStatusChange = async (id, newStatus) => {
    try {
      const { error } = await supabase
        .from('testimonials')
        .update({ status: newStatus })
        .eq('id', id);

      if (error) throw error;

      toast.success(`Testimonial marked as ${newStatus}`);
      setTestimonials(testimonials.map(t => t.id === id ? { ...t, status: newStatus } : t));
    } catch {
      toast.error(`Failed to update status`);
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this testimonial?')) {
      try {
        const { error } = await supabase
          .from('testimonials')
          .delete()
          .eq('id', id);

        if (error) throw error;

        toast.success('Testimonial deleted');
        setTestimonials(testimonials.filter(t => t.id !== id));
      } catch {
        toast.error('Failed to delete testimonial');
      }
    }
  };

  const filteredTestimonials = testimonials
    .filter(t => {
      if (activeTab !== 'all' && t.status !== activeTab) return false;
      const q = searchQuery.trim().toLowerCase();
      if (q && !(t.name || '').toLowerCase().includes(q)) return false;
      return true;
    })
    .sort((a, b) => {
      const timeA = new Date(a.created_at || a.createdAt || 0).getTime();
      const timeB = new Date(b.created_at || b.createdAt || 0).getTime();
      if (sortBy === 'newest') return timeB - timeA;
      if (sortBy === 'oldest') return timeA - timeB;
      return 0;
    });

  const stats = {
    total: testimonials.length,
    pending: testimonials.filter(t => t.status === 'pending').length,
    approved: testimonials.filter(t => t.status === 'approved').length,
    rejected: testimonials.filter(t => t.status === 'rejected').length,
  };

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--tx)] p-4 md:p-8 relative">
      <div className="absolute inset-0 z-0 pointer-events-none">
        <div className="noise-bg"></div>
      </div>

      <div className="max-w-7xl mx-auto relative z-10">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
          <div>
            <button
              onClick={() => navigate('/')}
              className="mb-4 text-sm font-medium hover:underline flex items-center gap-2 text-[var(--acc)]"
            >
              ← Back to Portfolio
            </button>
            <h1 className="text-3xl md:text-4xl font-bold text-[var(--acc)]">Testimonial Admin</h1>
            <p className="text-[var(--txs)] mt-2">Manage your portfolio reviews</p>
          </div>
          <button
            onClick={fetchTestimonials}
            className="flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-[var(--surf)] border border-[var(--border2)] hover:bg-[var(--surf2)] transition-colors w-fit"
          >
            <FiRefreshCw className={isLoading ? "animate-spin" : ""} /> Refresh
          </button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-8">
          {[
            { label: 'Total Visits', value: visitorCount !== null ? visitorCount : '-', color: 'text-[var(--acc)]' },
            { label: 'Reviews', value: stats.total, color: 'text-[var(--pt)]' },
            { label: 'Pending', value: stats.pending, color: 'text-amber-500' },
            { label: 'Approved', value: stats.approved, color: 'text-emerald-500' },
            { label: 'Rejected', value: stats.rejected, color: 'text-rose-500' },
          ].map(stat => (
            <div key={stat.label} className="p-6 rounded-2xl bg-[var(--surf)] border border-[var(--border2)] backdrop-blur-sm">
              <p className="text-sm text-[var(--txs)] mb-1">{stat.label}</p>
              <p className={`text-3xl font-bold ${stat.color}`}>{stat.value}</p>
            </div>
          ))}
        </div>

        {/* Filters and Tabs */}
        <div className="flex flex-col md:flex-row justify-between items-center gap-4 mb-8 bg-[var(--surf)] p-2 rounded-xl border border-[var(--border2)] backdrop-blur-sm">
          <div className="flex w-full md:w-auto overflow-x-auto gap-2">
            {['pending', 'approved', 'rejected', 'all'].map(tab => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-6 py-2 rounded-lg capitalize whitespace-nowrap transition-all ${activeTab === tab ? 'bg-[var(--surf2)] text-[var(--acc)] shadow-sm font-medium' : 'hover:bg-[var(--surf2)]/60 text-[var(--txs)] hover:text-[var(--tx)]'}`}
              >
                {tab}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-4 w-full md:w-auto">
            <div className="relative w-full md:w-64">
              <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--txm)]" />
              <input
                type="text"
                placeholder="Search by name..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-[var(--bg)]/60 border border-[var(--border2)] rounded-lg focus:outline-none focus:border-[var(--acc)] text-sm"
              />
            </div>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="bg-[var(--bg)]/60 border border-[var(--border2)] rounded-lg px-4 py-2 text-sm focus:outline-none focus:border-[var(--acc)]"
            >
              <option value="newest">Newest</option>
              <option value="oldest">Oldest</option>
            </select>
          </div>
        </div>

        {/* List */}
        {isLoading ? (
          <div className="flex justify-center py-20">
            <div className="w-10 h-10 border-4 border-[var(--acc)] border-t-transparent rounded-full animate-spin"></div>
          </div>
        ) : filteredTestimonials.length === 0 ? (
          <div className="text-center py-20 text-[var(--txm)] bg-[var(--surf)] rounded-2xl border border-[var(--border2)]">
            <p>No testimonials found in this category.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <AnimatePresence>
              {filteredTestimonials.map(t => (
                <motion.div
                  key={t.id}
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="p-6 rounded-2xl bg-[var(--surf)] border border-[var(--border2)] backdrop-blur-sm flex flex-col h-full"
                >
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <h3 className="font-bold text-lg text-[var(--tx)]">{t.name}</h3>
                      <p className="text-sm text-[var(--txs)]">{t.role} {t.company && `• ${t.company}`}</p>
                      <p className="text-xs text-[var(--txm)] mt-1">
                        {new Date(t.created_at || t.createdAt || Date.now()).toLocaleDateString()}
                      </p>
                    </div>
                    <span className={`text-xs px-3 py-1 rounded-full uppercase font-bold tracking-wider
                      ${t.status === 'approved' ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20' :
                        t.status === 'rejected' ? 'bg-rose-500/10 text-rose-500 border border-rose-500/20' :
                        'bg-amber-500/10 text-amber-500 border border-amber-500/20'}`}
                    >
                      {t.status}
                    </span>
                  </div>

                  <p className="italic text-[var(--txs)] flex-grow mb-6 text-sm leading-relaxed">
                    "{t.feedback}"
                  </p>

                  <div className="flex gap-2 mt-auto pt-4 border-t border-[var(--border)]">
                    {t.status !== 'approved' && (
                      <button
                        onClick={() => handleStatusChange(t.id, 'approved')}
                        className="flex-1 flex items-center justify-center gap-2 py-2 rounded-lg bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500/20 transition-colors text-sm font-medium border border-emerald-500/20"
                      >
                        <FiCheck /> Approve
                      </button>
                    )}
                    {t.status !== 'rejected' && (
                      <button
                        onClick={() => handleStatusChange(t.id, 'rejected')}
                        className="flex-1 flex items-center justify-center gap-2 py-2 rounded-lg bg-rose-500/10 text-rose-500 hover:bg-rose-500/20 transition-colors text-sm font-medium border border-rose-500/20"
                      >
                        <FiX /> Reject
                      </button>
                    )}
                    <button
                      onClick={() => handleDelete(t.id)}
                      className="w-12 flex items-center justify-center py-2 rounded-lg bg-[var(--surf2)] text-[var(--txm)] hover:bg-rose-500/20 hover:text-rose-500 transition-colors border border-[var(--border)] hover:border-rose-500/20"
                    >
                      <FiTrash2 />
                    </button>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>
      <ToastContainer theme="dark" position="bottom-right" />
    </div>
  );
};

export default AdminTestimonials;
