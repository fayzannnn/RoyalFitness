import React, { useEffect, useRef, useState } from "react";

export function Container({ as: Element = "div", className = "", children, ...props }) {
  return (
    <Element className={`ui-container ${className}`.trim()} {...props}>
      {children}
    </Element>
  );
}

export function Button({ as: Element = "button", variant = "primary", className = "", children, ...props }) {
  return (
    <Element className={`ui-button ui-button-${variant} ${className}`.trim()} {...props}>
      {children}
    </Element>
  );
}

export function Card({ as: Element = "div", className = "", children, ...props }) {
  return (
    <Element className={`ui-card ${className}`.trim()} {...props}>
      {children}
    </Element>
  );
}

export function SectionHeading({ eyebrow, title, accent, className = "" }) {
  return (
    <div className={`ui-section-heading ${className}`.trim()}>
      {eyebrow && <p className="ui-eyebrow">{eyebrow}</p>}
      <h2>{title}{accent && <> <span>{accent}</span></>}</h2>
    </div>
  );
}

export function Marquee({ items = ["Physical Fitness", "Strength Training", "Weight Gain", "Weightlifting", "Cardio", "Zumba"] }) {
  return (
    <div className="ui-marquee" aria-label={`Our services: ${items.join(", ")}`}>
      <div className="ui-marquee-track">
        {[0, 1].map(copy => (
          <div className="ui-marquee-group" key={copy} aria-hidden={copy === 1 ? "true" : undefined}>
            {items.map(item => <span className="ui-marquee-item" key={`${copy}-${item}`}>{item}</span>)}
          </div>
        ))}
      </div>
    </div>
  );
}

export function Reveal({ children, className = "", delay = 0, as: Element = "div", ...props }) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion || !("IntersectionObserver" in window)) {
      setVisible(true);
      return undefined;
    }

    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setVisible(true);
        observer.disconnect();
      }
    }, { threshold: 0.12 });
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);

  return (
    <Element
      ref={ref}
      className={`ui-reveal ${visible ? "is-visible" : ""} ${className}`.trim()}
      style={{ "--reveal-delay": `${delay}s` }}
      {...props}
    >
      {children}
    </Element>
  );
}

export function Input({ label, id, error, className = "", ...props }) {
  const inputId = id || props.name;
  return (
    <div className="ui-field">
      {label && <label className="ui-label" htmlFor={inputId}>{label}</label>}
      <input
        id={inputId}
        className={`ui-input ${error ? "has-error" : ""} ${className}`.trim()}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${inputId}-error` : undefined}
        {...props}
      />
      {error && <span className="ui-field-error" id={`${inputId}-error`}>{error}</span>}
    </div>
  );
}

export function Modal({ open, onClose, title, className = "", children }) {
  const modalRef = useRef(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return undefined;
    const previousFocus = document.activeElement;
    const modal = modalRef.current;
    const getFocusable = () => Array.from(modal?.querySelectorAll(
      'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
    ) || []).filter(element => element.getClientRects().length > 0);
    const focusable = getFocusable();
    (focusable[0] || modal)?.focus();

    const handleKeyDown = event => {
      if (event.key === "Escape") {
        onCloseRef.current();
        return;
      }
      if (event.key !== "Tab") return;
      const currentFocusable = getFocusable();
      if (currentFocusable.length === 0) {
        event.preventDefault();
        modal?.focus();
      } else if (event.shiftKey && document.activeElement === currentFocusable[0]) {
        event.preventDefault();
        currentFocusable[currentFocusable.length - 1].focus();
      } else if (!event.shiftKey && document.activeElement === currentFocusable[currentFocusable.length - 1]) {
        event.preventDefault();
        currentFocusable[0].focus();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      if (previousFocus instanceof HTMLElement && document.contains(previousFocus)) previousFocus.focus();
    };
  }, [open]);

  if (!open) return null;
  return (
    <div className="ui-modal-backdrop" onMouseDown={event => {
      if (event.target === event.currentTarget) onClose();
    }}>
      <section
        ref={modalRef}
        className={`ui-modal ${className}`.trim()}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
      >
        {children}
      </section>
    </div>
  );
}

export function Skeleton({ className = "", ...props }) {
  return <span className={`ui-skeleton ${className}`.trim()} aria-hidden="true" {...props} />;
}

export function CountUp({ value, prefix = "", duration = 900, format = number => number.toLocaleString("en-IN") }) {
  const ref = useRef(null);
  const [count, setCount] = useState(0);

  useEffect(() => {
    const target = Number(value);
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion || !("IntersectionObserver" in window)) {
      setCount(target);
      return undefined;
    }

    let frame;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      const start = performance.now();
      const animate = now => {
        const progress = Math.min((now - start) / duration, 1);
        setCount(Math.round(target * (1 - (1 - progress) ** 3)));
        if (progress < 1) frame = requestAnimationFrame(animate);
      };
      frame = requestAnimationFrame(animate);
      observer.disconnect();
    }, { threshold: 0.2 });
    if (ref.current) observer.observe(ref.current);
    return () => {
      observer.disconnect();
      if (frame) cancelAnimationFrame(frame);
    };
  }, [duration, value]);

  return <span ref={ref}>{prefix}{format(count)}</span>;
}
