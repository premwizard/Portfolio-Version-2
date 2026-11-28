import { supabase, isSupabaseReachable, markSupabaseNetworkError } from '../lib/supabase';

const VISITED_KEY = 'portfolio_visited';
const CACHED_COUNT_KEY = 'portfolio_visitor_count';
const TWENTY_FOUR_HOURS = 24 * 60 * 60 * 1000;

let inFlightIncrement = null;

const getCachedCount = () => {
  try {
    const raw = localStorage.getItem(CACHED_COUNT_KEY);
    const parsed = raw ? parseInt(raw, 10) : NaN;
    return Number.isFinite(parsed) ? parsed : null;
  } catch {
    return null;
  }
};

const setCachedCount = (count) => {
  try {
    if (Number.isFinite(count)) {
      localStorage.setItem(CACHED_COUNT_KEY, String(count));
    }
  } catch {
    // Ignore storage quota / privacy mode errors
  }
};

export const getVisitorCount = async () => {
  if (!supabase || !isSupabaseReachable()) {
    return getCachedCount();
  }

  try {
    const { data, error } = await supabase
      .from('portfolio_stats')
      .select('visits')
      .eq('id', 1)
      .single();

    if (error) {
      markSupabaseNetworkError(error);
      return getCachedCount();
    }

    const visits = data?.visits ?? null;
    if (visits !== null) setCachedCount(visits);
    return visits;
  } catch (error) {
    markSupabaseNetworkError(error);
    return getCachedCount();
  }
};

export const incrementVisitorCount = async () => {
  if (inFlightIncrement) return inFlightIncrement;

  inFlightIncrement = (async () => {
    if (!supabase || !isSupabaseReachable()) {
      return getCachedCount();
    }

    try {
      let lastVisit = null;
      try {
        lastVisit = localStorage.getItem(VISITED_KEY);
      } catch {
        // Ignore storage errors
      }

      const now = Date.now();
      if (lastVisit && now - parseInt(lastVisit, 10) < TWENTY_FOUR_HOURS) {
        return await getVisitorCount();
      }

      const { data, error: fetchError } = await supabase
        .from('portfolio_stats')
        .select('visits')
        .eq('id', 1)
        .single();

      if (fetchError) {
        markSupabaseNetworkError(fetchError);
        return getCachedCount();
      }

      const currentCount = data?.visits;
      if (typeof currentCount !== 'number') return getCachedCount();

      const newCount = currentCount + 1;
      const { error: updateError } = await supabase
        .from('portfolio_stats')
        .update({ visits: newCount })
        .eq('id', 1);

      if (updateError) {
        markSupabaseNetworkError(updateError);
        return currentCount;
      }

      try {
        localStorage.setItem(VISITED_KEY, String(now));
      } catch {
        // Ignore storage errors
      }
      setCachedCount(newCount);
      return newCount;
    } catch (error) {
      markSupabaseNetworkError(error);
      return getCachedCount();
    } finally {
      inFlightIncrement = null;
    }
  })();

  return inFlightIncrement;
};
