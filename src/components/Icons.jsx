// Inline stroke icons (no icon library — keeps the bundle small).
const base = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true, focusable: 'false' };
const I = (paths) =>
  function Icon({ className = 'h-4 w-4', ...rest }) {
    return (
      <svg viewBox="0 0 24 24" className={className} {...base} {...rest}>
        {paths}
      </svg>
    );
  };

export const ArrowRight = I(<path d="M4 12h15m-5-5 5 5-5 5" />);
export const ArrowLeft = I(<path d="M20 12H5m5 5-5-5 5-5" />);
export const ChevronLeft = I(<path d="m15 6-6 6 6 6" />);
export const ChevronRight = I(<path d="m9 6 6 6-6 6" />);
export const Close = I(<path d="M6 6l12 12M18 6 6 18" />);
export const Menu = I(<path d="M4 7h16M4 12h16M4 17h10" />);
export const Search = I(<><circle cx="11" cy="11" r="6.5" /><path d="m20 20-4.2-4.2" /></>);
export const Download = I(<path d="M12 4v11m-4.5-4.5L12 15l4.5-4.5M5 19.5h14" />);
export const External = I(<path d="M14 5h5v5m0-5-8 8M18 14v4.5a.5.5 0 0 1-.5.5h-12a.5.5 0 0 1-.5-.5v-12a.5.5 0 0 1 .5-.5H10" />);
export const DocumentIcon = I(<><path d="M7 3.5h7l4 4v13H7z" /><path d="M14 3.5v4h4M9.5 12h6M9.5 15h6M9.5 18h4" /></>);
export const Phone = I(<path d="M5 4.5h3l1.5 4-2 1.2a11 11 0 0 0 6.8 6.8l1.2-2 4 1.5v3a1.5 1.5 0 0 1-1.6 1.5C10.6 20 4 13.4 3.5 6.1A1.5 1.5 0 0 1 5 4.5Z" />);
export const Mail = I(<><rect x="3.5" y="5.5" width="17" height="13" rx="1" /><path d="m4 6.5 8 6 8-6" /></>);
export const MapPin = I(<><path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11Z" /><circle cx="12" cy="10" r="2.3" /></>);
export const Clock = I(<><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></>);
export const Play = ({ className = 'h-5 w-5' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true" focusable="false"><path d="M8 5.5v13l10.5-6.5z" fill="currentColor" /></svg>
);
export const Star = ({ className = 'h-4 w-4', filled = true }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true" focusable="false">
    <path d="m12 3.5 2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.8z" fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
  </svg>
);
export const Quote = ({ className = 'h-8 w-8' }) => (
  <svg viewBox="0 0 32 32" className={className} aria-hidden="true" focusable="false"><path d="M13 8c-4.4 1.6-7 5.2-7 10v6h7v-7H9.6c.2-2.8 1.8-4.9 4.4-6zm13 0c-4.4 1.6-7 5.2-7 10v6h7v-7h-3.4c.2-2.8 1.8-4.9 4.4-6z" fill="currentColor" /></svg>
);
export const Scale = I(<><path d="M12 4v16M8 20h8M5 7h14" /><path d="M7 7 4.5 13a2.5 2.5 0 0 0 5 0Zm10 0-2.5 6a2.5 2.5 0 0 0 5 0Z" /></>);
export const Columns = I(<><path d="M3.5 9.5 12 4l8.5 5.5z" /><path d="M5.5 10v7.5M9.5 10v7.5M14.5 10v7.5M18.5 10v7.5M4 20h16" /></>);
export const Gavel = I(<><path d="m14 4.5 5.5 5.5M11 7.5 16.5 13M12.5 6l4 4-3 3-4-4zM10.5 12 4 18.5" /><path d="M13 20h7" /></>);
export const Shield = I(<path d="M12 3.5 19 6v5.5c0 4.4-3 7.7-7 9-4-1.3-7-4.6-7-9V6z" />);
export const Book = I(<path d="M4.5 5.5A2 2 0 0 1 6.5 3.5H19v15H6.5a2 2 0 0 0-2 2zM4.5 20.5v-15M8.5 7.5h7" />);

export const ChevronDown = I(<path d="m6 9 6 6 6-6" />);
export const ArrowUpRight = I(<path d="M7 17 17 7M9 7h8v8" />);
export const Plus = I(<path d="M12 5v14M5 12h14" />);
export const Minus = I(<path d="M5 12h14" />);
export const Check = I(<path d="m5 12.5 4.5 4.5L19 7.5" />);
export const Copy = I(<><rect x="8.5" y="8.5" width="11" height="11" rx="1.5" /><path d="M15.5 8.5v-3a1 1 0 0 0-1-1h-9a1 1 0 0 0-1 1v9a1 1 0 0 0 1 1h3" /></>);
export const Lock = I(<><rect x="5" y="10.5" width="14" height="9.5" rx="1.5" /><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5M12 14.5v2" /></>);
export const Speaker = I(<><path d="M4 9.5v5h3.2L12 18.5v-13L7.2 9.5z" /><path d="M15.5 9.2a4 4 0 0 1 0 5.6M18 6.8a7.4 7.4 0 0 1 0 10.4" /></>);
export const Pause = I(<path d="M8.5 6v12M15.5 6v12" />);
export const Stop = I(<rect x="6.5" y="6.5" width="11" height="11" rx="1" />);
export const SkipNext = I(<path d="M7 6.5 14.5 12 7 17.5zM17.5 6.5v11" />);
export const SkipPrev = I(<path d="M17 6.5 9.5 12l7.5 5.5zM6.5 6.5v11" />);
export const Calendar = I(<><rect x="4" y="5.5" width="16" height="14.5" rx="1.5" /><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4M8 13.5h2M14 13.5h2M8 16.8h2M14 16.8h2" /></>);
export const Printer = I(<><path d="M7 8.5v-5h10v5M7 17H5a1 1 0 0 1-1-1V9.5a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1V16a1 1 0 0 1-1 1h-2" /><path d="M7 14h10v6.5H7zM16.5 11.3h.1" /></>);
export const Trash = I(<path d="M5 7h14M10 7V4.5h4V7M7 7l.8 12.5h8.4L17 7M10.2 10.5v5.5M13.8 10.5v5.5" />);
export const Pencil = I(<path d="m4.5 19.5 1-4L16 5l3 3L8.5 18.5zM13.5 7.5l3 3" />);
export const History = I(<><path d="M4.5 12a7.5 7.5 0 1 0 2.4-5.5M4.5 4.5v4h4" /><path d="M12 8v4.2l2.8 1.8" /></>);
export const Dots = I(<path d="M6 12h.1M12 12h.1M18 12h.1" strokeWidth="2.6" />);
export const LogOut = I(<path d="M14 5H6a1 1 0 0 0-1 1v12a1 1 0 0 0 1 1h8M10.5 12H20m-3.5-3.5L20 12l-3.5 3.5" />);
export const Bookmark = I(<path d="M7 4h10v16l-5-3.8L7 20z" />);
export const Grid = I(<path d="M4.5 4.5h6v6h-6zM13.5 4.5h6v6h-6zM4.5 13.5h6v6h-6zM13.5 13.5h6v6h-6z" />);
export const Alert = I(<path d="M12 4.5 21 19.5H3zM12 10v4.5M12 17v.1" />);
export const Settings = I(<><circle cx="12" cy="12" r="2.8" /><path d="M12 3.5v2.6M12 17.9v2.6M3.5 12h2.6M17.9 12h2.6M6 6l1.8 1.8M16.2 16.2 18 18M18 6l-1.8 1.8M7.8 16.2 6 18" /></>);
export const Eye = I(<><path d="M2.5 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12Z" /><circle cx="12" cy="12" r="3" /></>);
export const EyeOff = I(<path d="M4 4l16 16M9.900 5.800A9.600 9.600 0 0 1 12 5.500c6 0 9.500 6.500 9.500 6.500a16 16 0 0 1-3 3.700M6.600 7.400A15.600 15.600 0 0 0 2.500 12S6 18.500 12 18.500c1.700 0 3.200-.5 4.500-1.200M9.800 9.900a3 3 0 0 0 4.200 4.200" />);
export const Keyboard = I(<><rect x="3" y="6.500" width="18" height="11" rx="1.500" /><path d="M6.500 10h.1M10 10h.1M13.500 10h.1M17 10h.1M7.500 14h9" /></>);
export const Sort = I(<path d="M5 7h14M5 12h9.500M5 17h5" />);
export const Undo = I(<path d="M9 7 4.500 11.500 9 16M5 11.500h8.500a5 5 0 0 1 0 10H11" transform="translate(0 -2)" />);
export const Replay = I(<path d="M5 12a7.500 7.500 0 1 0 2.300-5.400M5 4v4h4" />);
export const Camera = I(<><path d="M4 8h3.5L9 5.500h6L16.500 8H20a.8.8 0 0 1 .8.8v9.700a.8.8 0 0 1-.8.8H4a.8.8 0 0 1-.8-.8V8.800A.8.8 0 0 1 4 8Z" /><circle cx="12" cy="13" r="3.600" /></>);
export const Screen = I(<><rect x="3.500" y="5" width="17" height="12" rx="1.500" /><path d="m10.500 8.500 4 2.500-4 2.500zM8.500 20h7" /></>);
export const Globe = I(<><circle cx="12" cy="12" r="8.5" /><path d="M3.5 12h17M12 3.5c2.6 2.4 3.8 5.2 3.8 8.5s-1.2 6.1-3.8 8.5c-2.6-2.4-3.8-5.2-3.8-8.5s1.2-6.1 3.8-8.5z" /></>);

export const Social = {
  youtube: I(<><rect x="3" y="6" width="18" height="12" rx="3.5" /><path d="m10.5 9.5 4 2.5-4 2.5z" fill="currentColor" /></>),
  instagram: I(<><rect x="4" y="4" width="16" height="16" rx="4.5" /><circle cx="12" cy="12" r="3.6" /><circle cx="16.8" cy="7.2" r=".6" fill="currentColor" /></>),
  linkedin: I(<><rect x="4" y="4" width="16" height="16" rx="2" /><path d="M8 10.5V16M8 7.8v.1M11.5 16v-3.2c0-1.4.9-2.3 2.1-2.3s1.9.8 1.9 2.3V16M11.5 10.5V16" /></>),
  facebook: I(<path d="M14.5 8H16V5h-2a3.5 3.5 0 0 0-3.5 3.5V11H8.5v3h2v6h3v-6h2.2l.5-3h-2.7V9a1 1 0 0 1 1-1Z" />),
  x: I(<path d="m5 5 14 14M19 5l-5.6 6.4M10.5 13.6 5 19" />),
};
