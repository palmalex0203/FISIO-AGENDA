/** Icone a tratto, ereditano colore e dimensione dal contenitore. */

const base = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
  className: "h-6 w-6 shrink-0",
};

export const PhoneIcon = () => (
  <svg {...base}>
    <path d="M5 4h3.5l1.7 4.3-2.2 1.4a11 11 0 0 0 6.3 6.3l1.4-2.2L20 15.5V19a1.5 1.5 0 0 1-1.6 1.5A16 16 0 0 1 3.5 5.6 1.5 1.5 0 0 1 5 4Z" />
  </svg>
);

export const NavigateIcon = () => (
  <svg {...base}>
    <path d="M20.5 3.5 3.5 10.6l7 2.9 2.9 7 7.1-17Z" />
  </svg>
);

export const PlusIcon = () => (
  <svg {...base} strokeWidth={2.5}>
    <path d="M12 5v14M5 12h14" />
  </svg>
);

export const SearchIcon = () => (
  <svg {...base} className="h-5 w-5 shrink-0">
    <circle cx="11" cy="11" r="6.5" />
    <path d="m16 16 4 4" />
  </svg>
);

export const ChevronIcon = () => (
  <svg {...base} className="h-5 w-5 shrink-0">
    <path d="m9 6 6 6-6 6" />
  </svg>
);

export const CheckIcon = () => (
  <svg {...base} strokeWidth={2.5}>
    <path d="m5 12.5 4.5 4.5L19 7.5" />
  </svg>
);

export const PinIcon = () => (
  <svg {...base} className="h-5 w-5 shrink-0">
    <path d="M12 21s-6.5-6.2-6.5-11.2a6.5 6.5 0 0 1 13 0C18.5 14.8 12 21 12 21Z" />
    <circle cx="12" cy="9.8" r="2.3" />
  </svg>
);

export const SmallPhoneIcon = () => (
  <svg {...base} className="h-5 w-5 shrink-0">
    <path d="M5 4h3.5l1.7 4.3-2.2 1.4a11 11 0 0 0 6.3 6.3l1.4-2.2L20 15.5V19a1.5 1.5 0 0 1-1.6 1.5A16 16 0 0 1 3.5 5.6 1.5 1.5 0 0 1 5 4Z" />
  </svg>
);

export const BackIcon = () => (
  <svg {...base} className="h-5 w-5 shrink-0">
    <path d="m15 6-6 6 6 6" />
  </svg>
);
