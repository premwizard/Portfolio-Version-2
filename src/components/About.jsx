import React, { useRef } from 'react';
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion';

const ProfileCard3D = () => {
  const cardRef = useRef(null);
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const glareX = useMotionValue(50);
  const glareY = useMotionValue(50);

  const rotateX = useSpring(useTransform(mouseY, [-0.5, 0.5], [12, -12]), {
    stiffness: 220,
    damping: 22,
  });
  const rotateY = useSpring(useTransform(mouseX, [-0.5, 0.5], [-12, 12]), {
    stiffness: 220,
    damping: 22,
  });

  const sheenBackground = useTransform(
    [glareX, glareY],
    ([x, y]) =>
      `radial-gradient(circle at ${x}% ${y}%, color-mix(in srgb, var(--acc) 22%, transparent), transparent 55%)`
  );

  const handleMouseMove = (e) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    mouseX.set(px - 0.5);
    mouseY.set(py - 0.5);
    glareX.set(px * 100);
    glareY.set(py * 100);
  };

  const handleMouseLeave = () => {
    mouseX.set(0);
    mouseY.set(0);
    glareX.set(50);
    glareY.set(50);
  };

  return (
    <div className="relative mx-auto w-full max-w-sm" style={{ perspective: 1100 }}>
      {/* Soft ambient background glow (no box) */}
      <div
        className="pointer-events-none absolute -inset-6 -z-10 rounded-full opacity-75 blur-3xl transition-opacity duration-500 group-hover:opacity-100"
        style={{
          background:
            'radial-gradient(circle, color-mix(in srgb, var(--acc) 36%, transparent) 0%, color-mix(in srgb, var(--acc2) 18%, transparent) 45%, transparent 72%)',
        }}
        aria-hidden="true"
      />

      <motion.div
        ref={cardRef}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        style={{
          rotateX,
          rotateY,
          transformStyle: 'preserve-3d',
          borderColor: 'var(--border2)',
          background:
            'linear-gradient(145deg, color-mix(in srgb, var(--surf2) 92%, transparent), color-mix(in srgb, var(--bg) 95%, transparent))',
          boxShadow:
            '0 24px 60px -15px rgba(0, 0, 0, 0.55), 0 0 32px color-mix(in srgb, var(--acc) 22%, transparent)',
        }}
        animate={{ y: [0, -6, 0] }}
        transition={{ y: { duration: 5, repeat: Infinity, ease: 'easeInOut' } }}
        whileHover={{ scale: 1.03 }}
        className="relative w-full rounded-3xl border p-3 backdrop-blur-md"
      >
        {/* Dynamic 3D specular glare overlay */}
        <motion.div
          className="pointer-events-none absolute inset-0 z-20 rounded-3xl opacity-0 transition-opacity duration-300 group-hover:opacity-100"
          style={{ background: sheenBackground }}
          aria-hidden="true"
        />

        {/* Inner portrait frame lifted in 3D space */}
        <div
          className="relative aspect-[4/5] w-full overflow-hidden rounded-2xl border border-[var(--border)]"
          style={{ transform: 'translateZ(22px)' }}
        >
          <img
            src="/images/my-profile-img.jpg"
            alt="Profile picture"
            className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
            width={796}
            height={1024}
            loading="lazy"
            decoding="async"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[var(--bg)]/40 via-transparent to-transparent" />
        </div>
      </motion.div>
    </div>
  );
};

const About = () => {
  return (
    <section
      id="about"
      className="relative z-10 py-20 sm:py-24 px-4 sm:px-6 lg:px-8 overflow-x-clip bg-transparent transition-colors duration-300"
    >
      <div className="max-w-7xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-100px' }}
          transition={{ duration: 0.8 }}
          className="text-center mb-12 sm:mb-14 transition-colors duration-300"
        >
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight text-[var(--tx)]">
            About <span className="text-primary italic font-serif text-glow">Me</span>
          </h2>
          <div className="mx-auto mt-4 mb-4 h-px w-28 bg-gradient-to-r from-transparent via-[var(--acc)] to-transparent" />
          <p className="mx-auto max-w-2xl text-sm sm:text-base leading-relaxed text-[var(--txs)]">
            AI Product Engineer crafting intelligent, scalable, and user-centered full-stack systems.
          </p>
        </motion.div>

        <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
          <motion.div
            initial={{ opacity: 0, x: -40 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="space-y-6 font-light leading-relaxed text-base lg:text-lg order-2 lg:order-1 transition-colors duration-300"
            style={{ color: 'var(--color-text-secondary)' }}
          >
            <p className="text-justify">
              Hi, I&apos;m <strong className="text-primary font-medium">Prem M</strong>, a Computer Science and Technology graduate from SNS College of Engineering, currently working as an <strong className="text-primary font-medium">AI Engineer at Courserev.ai</strong>. I work at the intersection of <strong className="text-primary font-medium">AI product engineering, full-stack development, and UI/UX design</strong>, with a focus on building scalable, intelligent, and impactful digital solutions.
            </p>
            <p className="text-justify">
              I enjoy developing end-to-end applications that combine intelligent systems with clean, intuitive, and user-centered design. My work primarily focuses on building AI-powered products, particularly in the healthcare domain, where technology has the potential to solve real-world challenges and improve lives.
            </p>
            <p className="text-justify">
              I&apos;m particularly interested in working with <strong className="text-primary font-medium">Large Language Models (LLMs), Retrieval-Augmented Generation (RAG), and modern full-stack technologies</strong> to build smart, efficient, and accessible solutions. My goal is not just to develop applications, but to create meaningful products that solve practical problems and are ready for real-world use.
            </p>

            <div className="grid grid-cols-2 gap-6 pt-6">
              <div>
                <h4 className="text-primary font-mono text-sm mb-1 transition-colors duration-300">01. Focus</h4>
                <p className="text-sm transition-colors duration-300" style={{ color: 'var(--color-text-muted)' }}>
                  Healthcare technology solutions.
                </p>
              </div>
              <div>
                <h4 className="text-primary font-mono text-sm mb-1 transition-colors duration-300">02. Mission</h4>
                <p className="text-sm transition-colors duration-300" style={{ color: 'var(--color-text-muted)' }}>
                  Building scalable products that create meaningful impact.
                </p>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.92 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8, delay: 0.3 }}
            className="relative flex justify-center order-1 lg:order-2 group"
          >
            <ProfileCard3D />
          </motion.div>
        </div>
      </div>
    </section>
  );
};

export default About;