import React, { useEffect, useMemo, useRef, useState } from 'react';
import { m, useMotionValue, useSpring } from 'framer-motion';
import emailjs from 'emailjs-com';
import { isValidEmail, sanitizeMultiline, sanitizeSingleLine } from '../utils/sanitize';

const steps = [
  {
    key: 'name',
    label: 'Name',
    prompt: 'Welcome to Mission Control. First, what should I call you?',
    placeholder: 'Type your name…',
    maxLength: 80,
    quickReplies: ['Client', 'Prospective Partner', 'Guest'],
  },
  {
    key: 'email',
    label: 'Email',
    prompt: 'Perfect. What email should I use to reach you?',
    placeholder: 'name@company.com',
    maxLength: 120,
    quickReplies: ['contact@company.com', 'info@organization.com', 'support@business.com'],
  },
  {
    key: 'reason',
    label: 'Reason',
    prompt: 'What brings you here today? Select one.',
    maxLength: 60,
    quickReplies: ['Collaboration', 'Employment Opportunity', 'Project Inquiry', 'Other'],
  },
  {
    key: 'message',
    label: 'Message',
    prompt: 'Awesome. Give me the quick brief for your message.',
    placeholder: 'Share your idea, timeline, or ask…',
    maxLength: 1500,
    quickReplies: ['Regarding a product idea', 'Assistance with a launch', 'Discussion about an opportunity'],
  },
];

const CONTACT_COOLDOWN_KEY = 'portfolio_last_contact_ts';
const CONTACT_COOLDOWN_MS = 60 * 1000;

const Contact = () => {
  const [stepIndex, setStepIndex] = useState(0);
  const [history, setHistory] = useState([{ from: 'bot', text: steps[0].prompt }]);
  const [responses, setResponses] = useState({ name: '', email: '', reason: '', message: '' });
  const [inputValue, setInputValue] = useState('');
  const [status, setStatus] = useState('idle');
  const [error, setError] = useState('');
  const inputRef = useRef(null);
  const sentOnceRef = useRef(false);

  // 3D tilt + pointer-following specular highlight for the liquid glass card
  const cardRef = useRef(null);
  const tiltX = useMotionValue(0);
  const tiltY = useMotionValue(0);
  const tiltSpring = { stiffness: 150, damping: 20, mass: 0.6 };
  const rotateX = useSpring(tiltX, tiltSpring);
  const rotateY = useSpring(tiltY, tiltSpring);
  const handleCardMove = (e) => {
    const el = cardRef.current;
    if (!el || e.pointerType === 'touch') return;
    const r = el.getBoundingClientRect();
    const nx = (e.clientX - r.left) / r.width;
    const ny = (e.clientY - r.top) / r.height;
    el.style.setProperty('--mx', `${nx * 100}%`);
    el.style.setProperty('--my', `${ny * 100}%`);
    el.style.setProperty('--glow', '1');
    tiltY.set((nx - 0.5) * 6); // degrees — subtle, it's a form
    tiltX.set((0.5 - ny) * 5);
  };
  const handleCardLeave = () => {
    cardRef.current?.style.setProperty('--glow', '0');
    tiltX.set(0);
    tiltY.set(0);
  };
  const serviceId = import.meta.env.VITE_EMAILJS_SERVICE_ID;
  const templateId = import.meta.env.VITE_EMAILJS_TEMPLATE_ID;
  const publicKey = import.meta.env.VITE_EMAILJS_PUBLIC_KEY;

  const currentStep = steps[stepIndex] || null;
  const isComplete = stepIndex >= steps.length;

  const progressDots = useMemo(
    () => steps.map((step, index) => ({
      label: step.label,
      active: index === stepIndex,
      completed: index < stepIndex,
    })),
    [stepIndex],
  );

  useEffect(() => {
    if (currentStep && inputRef.current && stepIndex > 0) {
      inputRef.current.focus();
    }
  }, [currentStep, stepIndex]);

  useEffect(() => {
    if (!serviceId || !templateId || !publicKey) return;
    emailjs.init(publicKey);
  }, [publicKey, serviceId, templateId]);

  useEffect(() => {
    if (!isComplete || sentOnceRef.current) return;
    sentOnceRef.current = true;

    const safeName = sanitizeSingleLine(responses.name, 80);
    const safeEmail = sanitizeSingleLine(responses.email, 120);
    const safeReason = sanitizeSingleLine(responses.reason, 60);
    const safeMessage = sanitizeMultiline(responses.message, 1500);

    const summaryMessage = `I received your message and am sending the details now. You asked to be contacted as ${safeName}, via ${safeEmail}, regarding ${safeReason}.`;
    const timer = window.setTimeout(() => {
      setHistory((prev) => [...prev, { from: 'bot', text: summaryMessage }]);
      setStatus('sending');
    }, 0);

    try {
      const lastTs = Number(localStorage.getItem(CONTACT_COOLDOWN_KEY) || 0);
      if (lastTs && Date.now() - lastTs < CONTACT_COOLDOWN_MS) {
        window.setTimeout(() => {
          setError('Please wait a minute before sending another message.');
          setStatus('failed');
        }, 0);
        return () => window.clearTimeout(timer);
      }
    } catch {
      // Ignore storage errors
    }

    if (!serviceId || !templateId || !publicKey) {
      window.setTimeout(() => {
        setError('Contact delivery is temporarily unavailable. Please reach out via LinkedIn or GitHub.');
        setStatus('failed');
      }, 0);
      return () => window.clearTimeout(timer);
    }

    const templateParams = {
      from_name: safeName,
      from_email: safeEmail,
      contact_reason: safeReason,
      message: safeMessage,
    };

    emailjs
      .send(serviceId, templateId, templateParams, publicKey)
      .then(() => {
        try {
          localStorage.setItem(CONTACT_COOLDOWN_KEY, String(Date.now()));
        } catch {
          // Ignore storage errors
        }
        setStatus('sent');
        setHistory((prev) => [
          ...prev,
          {
            from: 'bot',
            text: `Mission accomplished. Your note is on route. I’ll reply to ${safeEmail} shortly.`,
          },
        ]);
      })
      .catch(() => {
        setError('Unable to send your note right now. Please try again later or reach out via LinkedIn.');
        setStatus('failed');
      });

    return () => window.clearTimeout(timer);
  }, [isComplete, publicKey, responses, serviceId, templateId]);

  const handleUserSubmit = (answer) => {
    if (!currentStep) return;
    const raw = answer ?? inputValue;
    const value =
      currentStep.key === 'message'
        ? sanitizeMultiline(raw, currentStep.maxLength)
        : sanitizeSingleLine(raw, currentStep.maxLength);

    if (!value) {
      setError('Please enter a response to continue.');
      return;
    }

    setError('');
    setHistory((prev) => [...prev, { from: 'user', text: value }]);
    setResponses((prev) => ({ ...prev, [currentStep.key]: value }));
    setInputValue('');

    const nextStep = stepIndex + 1;
    if (nextStep < steps.length) {
      setTimeout(() => {
        setHistory((prev) => [...prev, { from: 'bot', text: steps[nextStep].prompt }]);
      }, 250);
      setStepIndex(nextStep);
      return;
    }

    setStepIndex(nextStep);
  };

  const handleQuickReply = (text) => {
    if (!currentStep) return;
    if (currentStep.key === 'reason') {
      handleUserSubmit(text);
      return;
    }
    setInputValue(text);
    setError('');
    if (currentStep.key === 'email') {
      return;
    }
  };

  const submitCurrentStep = () => {
    if (!currentStep) return;

    if (currentStep.key === 'email' && inputValue && !isValidEmail(inputValue)) {
      setError('Please enter a valid email address.');
      return;
    }

    handleUserSubmit(inputValue);
  };

  const renderStatusBadge = () => {
    if (status === 'sending') {
      return 'SENDING...';
    }
    if (status === 'sent') {
      return 'DELIVERED';
    }
    if (status === 'failed') {
      return 'ERROR';
    }
    return 'ONLINE';
  };

  return (
    <section id="contact" className="relative z-10 py-20 sm:py-24 px-4 sm:px-6 lg:px-8 overflow-x-clip bg-transparent">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-12 sm:mb-14">
          <m.h2
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight text-[var(--tx)]"
          >
            Get in <span className="text-primary italic font-serif text-glow">Touch</span>
          </m.h2>
          <div className="mx-auto mt-4 mb-4 h-px w-28 bg-gradient-to-r from-transparent via-[var(--acc)] to-transparent" />
          <p className="text-[var(--txs)] max-w-2xl mx-auto leading-relaxed text-sm sm:text-base">
            Experience a terminal-inspired contact flow for instant context, quick replies, and seamless email delivery.
          </p>
        </div>

        <div className="relative mx-auto max-w-5xl" style={{ perspective: 1400 }}>
        <m.div
          ref={cardRef}
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.1 }}
          onPointerMove={handleCardMove}
          onPointerLeave={handleCardLeave}
          style={{ rotateX, rotateY, transformPerspective: 1400 }}
          className="liquid-glass relative overflow-hidden rounded-[2rem]"
        >
          <div className="flex items-center justify-between px-5 py-4 border-b border-[color-mix(in_srgb,var(--tx)_8%,transparent)]">

            <div className="flex items-center gap-2">
            </div>
            <div className="flex items-center gap-3 text-sm md:text-base text-[var(--txs)]">
              <span className="inline-flex h-2.5 w-2.5 rounded-full bg-[var(--acc)] animate-pulse" />
              <span className="uppercase tracking-[0.35em]">{renderStatusBadge()}</span>
            </div>
          </div>

          <div className="px-6 py-6 md:px-8 md:py-8">
            <div className="mb-6 flex flex-wrap items-center gap-3 text-sm text-[var(--txm)]">
              {progressDots.map((dot, index) => (
                <div key={index} className="flex items-center gap-2">
                  <span
                    className={`h-2.5 w-2.5 rounded-full transition-all ${
                      dot.completed ? 'bg-primary' : dot.active ? 'bg-[var(--tx)]' : 'bg-[var(--border2)]'
                    }`}
                  />
                  <span className={`whitespace-nowrap ${dot.active ? 'text-[var(--tx)] font-medium' : 'text-[var(--txm)]'}`}>
                    {dot.label}
                  </span>
                </div>
              ))}
            </div>

            <div className="space-y-4">
              {history.map((item, index) => (
                <m.div
                  key={`${item.from}-${index}-${item.text.slice(0, 10)}`}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.35, delay: index * 0.04 }}
                  className={`max-w-3xl ${item.from === 'bot' ? 'self-start' : 'self-end'} flex flex-col gap-2`}
                >
                  <div
                    className={`liquid-glass-inner rounded-3xl px-4 py-3 text-sm leading-relaxed text-[var(--tx)] ${
                      item.from === 'bot' ? '' : 'liquid-glass-inner--accent'
                    }`}
                  >
                    {item.text}
                  </div>
                </m.div>
              ))}
            </div>

            <div className="mt-6 grid gap-3">
              {currentStep && currentStep.quickReplies ? (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {currentStep.quickReplies.map((reply) => (
                    <button
                      key={reply}
                      type="button"
                      onClick={() => handleQuickReply(reply)}
                      className="liquid-glass-inner liquid-glass-btn rounded-2xl px-4 py-3 text-left text-sm text-[var(--txs)] hover:text-[var(--tx)]"
                    >
                      {reply}
                    </button>
                  ))}
                </div>
              ) : null}

              {!isComplete ? (
                <div className="liquid-glass-inner w-full rounded-3xl p-4">
                  <label className="mb-2 block text-xs uppercase tracking-[0.35em] text-[var(--txm)]">
                    {currentStep?.label}
                  </label>
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                    <input
                      ref={inputRef}
                      maxLength={currentStep?.maxLength || 200}
                      value={inputValue}
                      onChange={(event) => setInputValue(event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter' && !event.shiftKey) {
                          event.preventDefault();
                          submitCurrentStep();
                        }
                      }}
                      className="flex-1 rounded-2xl border border-[color-mix(in_srgb,var(--tx)_12%,transparent)] bg-[color-mix(in_srgb,var(--bg)_45%,transparent)] px-4 py-3 text-[var(--tx)] shadow-[inset_0_2px_8px_rgba(0,0,0,0.25)] outline-none transition placeholder:text-[var(--txm)] focus:border-primary/60 focus:ring-2 focus:ring-primary/25"
                      placeholder={currentStep?.placeholder || 'Type your answer…'}
                      disabled={status === 'sending'}
                    />
                    <button
                      type="button"
                      onClick={submitCurrentStep}
                      disabled={status === 'sending'}
                      className="inline-flex items-center justify-center whitespace-nowrap rounded-2xl bg-gradient-to-br from-warm via-primary to-primary px-6 py-3 text-sm font-semibold text-[var(--tx-on-acc)] shadow-[inset_0_1px_0_rgba(255,255,255,0.45),inset_0_-2px_6px_rgba(0,0,0,0.2),0_10px_24px_-10px_var(--acc)] transition hover:-translate-y-0.5 hover:brightness-110 active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Next
                    </button>
                  </div>
                  <div className="mt-3 h-4 text-xs text-[var(--acc)] min-h-[1rem]">{error || 'Use the quick replies for a faster start.'}</div>
                </div>
              ) : (
                <div className="liquid-glass-inner rounded-3xl p-6 text-sm text-[var(--txs)]">
                  <div className="mb-4 text-[var(--tx)] font-medium">Conversation summary</div>
                  <div className="space-y-3">
                    <div className="liquid-glass-inner rounded-2xl p-4">
                      <p className="text-[var(--txm)] text-sm">Name</p>
                      <p className="mt-1 font-medium text-[var(--tx)]">{responses.name}</p>
                    </div>
                    <div className="liquid-glass-inner rounded-2xl p-4">
                      <p className="text-[var(--txm)] text-sm">Email</p>
                      <p className="mt-1 font-medium text-[var(--tx)]">{responses.email}</p>
                    </div>
                    <div className="liquid-glass-inner rounded-2xl p-4">
                      <p className="text-[var(--txm)] text-sm">Reason</p>
                      <p className="mt-1 font-medium text-[var(--tx)]">{responses.reason}</p>
                    </div>
                    <div className="liquid-glass-inner rounded-2xl p-4">
                      <p className="text-[var(--txm)] text-sm">Message</p>
                      <p className="mt-1 font-medium text-[var(--tx)]">{responses.message}</p>
                    </div>
                  </div>
                  <div className="mt-5 text-xs uppercase tracking-[0.35em] text-[var(--txm)]">
                    {status === 'sending' && 'Dispatching to EmailJS…'}
                    {status === 'sent' && 'Message delivered successfully.'}
                    {status === 'failed' && 'Delivery failed. See the chat thread above.'}
                  </div>
                </div>
              )}
            </div>
          </div>
        </m.div>
        </div>
      </div>
    </section>
  );
};

export default Contact;
