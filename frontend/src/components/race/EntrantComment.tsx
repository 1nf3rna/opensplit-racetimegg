import { useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

type Props = {
  text: string;
};

export default function EntrantComment({ text }: Props) {
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState({ top: 0, left: 0 });
  const triggerRef = useRef<HTMLButtonElement>(null);
  const tooltipRef = useRef<HTMLDivElement>(null);
  const tooltipId = useId();

  useLayoutEffect(() => {
    if (!open || !triggerRef.current || !tooltipRef.current) return;

    const trigger = triggerRef.current.getBoundingClientRect();
    const tooltip = tooltipRef.current.getBoundingClientRect();
    const margin = 8;
    const top = trigger.top - tooltip.height - margin;
    setPosition({
      top: Math.max(
        margin,
        Math.min(
          top >= margin ? top : trigger.bottom + margin,
          window.innerHeight - tooltip.height - margin,
        ),
      ),
      left: Math.max(
        margin,
        Math.min(
          trigger.right - tooltip.width,
          window.innerWidth - tooltip.width - margin,
        ),
      ),
    });

    // A portal keeps the popup outside the scrolling entrant list.
    const close = () => setOpen(false);
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    return () => {
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
    };
  }, [open, text]);

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className="entrantCommentButton"
        aria-label="View entrant comment"
        aria-describedby={open ? tooltipId : undefined}
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onClick={() => setOpen(true)}
        onKeyDown={(event) => {
          if (event.key === "Escape") setOpen(false);
        }}
      >
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          aria-hidden="true"
        >
          <path d="M21 15a2 2 0 0 1-2 2H8l-5 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
        </svg>
      </button>
      {open &&
        createPortal(
          <div
            ref={tooltipRef}
            id={tooltipId}
            role="tooltip"
            className="entrantCommentTooltip"
            style={position}
          >
            {text}
          </div>,
          document.body,
        )}
    </>
  );
}
