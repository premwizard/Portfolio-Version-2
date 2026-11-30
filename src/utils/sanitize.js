// eslint-disable-next-line no-control-regex
const CONTROL_CHARS_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;
// eslint-disable-next-line no-control-regex
const SINGLE_LINE_CTRL_RE = /[\u0000-\u001F\u007F]/g;

const EMAIL_RE =
  /^[^\s@<>()[\]\\.,;:\s@"]+(\.[^\s@<>()[\]\\.,;:\s@"]+)*@([^\s@]+\.)+[^\s@]{2,}$/;

export const sanitizeSingleLine = (value, maxLength = 120) => {
  if (typeof value !== 'string') return '';
  return value
    .replace(SINGLE_LINE_CTRL_RE, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength);
};

export const sanitizeMultiline = (value, maxLength = 1500) => {
  if (typeof value !== 'string') return '';
  return value
    .replace(/\r\n?/g, '\n')
    .replace(CONTROL_CHARS_RE, '')
    .trim()
    .slice(0, maxLength);
};

export const isValidEmail = (value) => {
  if (typeof value !== 'string') return false;
  const cleaned = value.trim();
  return cleaned.length <= 254 && EMAIL_RE.test(cleaned);
};

/**
 * Validates and normalizes LinkedIn profile URLs or handles.
 * Rejects dangerous protocols (javascript:, data:, etc.) and non-LinkedIn hosts.
 */
export const sanitizeLinkedinUrl = (raw) => {
  if (typeof raw !== 'string') return '';
  const cleaned = raw.replace(SINGLE_LINE_CTRL_RE, '').trim().slice(0, 220);
  if (!cleaned) return '';

  // Reject any explicit non-http(s) scheme like javascript:, data:, vbscript:
  if (/^[a-zA-Z][a-zA-Z\d+.-]*:/.test(cleaned) && !/^https?:\/\//i.test(cleaned)) {
    return '';
  }

  let candidate = cleaned;
  if (!/^https?:\/\//i.test(candidate)) {
    const normalized = candidate.replace(/^\/+/, '');
    if (/^(www\.|[a-z]{2}\.)?linkedin\.com\//i.test(normalized)) {
      candidate = `https://${normalized}`;
    } else if (/^[a-zA-Z0-9._-]{2,100}$/.test(normalized)) {
      candidate = `https://www.linkedin.com/in/${encodeURIComponent(normalized)}`;
    } else {
      return '';
    }
  }

  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return '';
    const host = parsed.hostname.toLowerCase();
    if (host !== 'linkedin.com' && !host.endsWith('.linkedin.com')) return '';
    return parsed.toString();
  } catch {
    return '';
  }
};
