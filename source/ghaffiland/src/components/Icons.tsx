// Small stroke icons for the redesigned chrome. Decorative unless a label is given by the parent control.
const base = {width: 22, height: 22, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2.4, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true};
export const IconPlay = ({size = 26}: {size?: number}) => <svg {...base} width={size} height={size} fill="currentColor" stroke="none"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.4-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5Z"/></svg>;
export const IconBack = () => <svg {...base}><path d="M15 5l-7 7 7 7"/></svg>;
export const IconChevron = () => <svg {...base} width={18} height={18}><path d="M9 5l7 7-7 7"/></svg>;
export const IconSound = ({on}: {on: boolean}) => <svg {...base}><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4Z" fill="currentColor"/>{on ? <path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/> : <path d="M16 9.5l5 5M21 9.5l-5 5"/>}</svg>;
export const IconParent = () => <svg {...base}><circle cx="9" cy="8" r="3.2"/><path d="M3.5 19c.6-3.4 2.8-5.2 5.5-5.2s4.9 1.8 5.5 5.2"/><circle cx="17" cy="10" r="2.4"/><path d="M15.8 14.4c2.4-.4 4.3 1.1 4.8 4.6"/></svg>;
export const IconBook = () => <svg {...base} width={18} height={18}><path d="M3 5.5c3-1.4 6-1.4 9 .6 3-2 6-2 9-.6v13c-3-1.4-6-1.4-9 .6-3-2-6-2-9-.6Z"/><path d="M12 6.1v13"/></svg>;
export const IconStar = () => <svg {...base} width={18} height={18}><path d="m12 3.6 2.6 5.3 5.8.8-4.2 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.2-4.1 5.8-.8Z"/></svg>;
export const IconClock = () => <svg {...base} width={18} height={18}><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>;
export const IconGrid = () => <svg {...base} width={18} height={18}><rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/></svg>;
export const IconHeart = () => <svg {...base} width={18} height={18}><path d="M12 19.5S4 14.8 4 9.3A4.3 4.3 0 0 1 12 7a4.3 4.3 0 0 1 8 2.3c0 5.5-8 10.2-8 10.2Z"/></svg>;
export const IconLock = () => <svg {...base} width={18} height={18}><rect x="5" y="10.5" width="14" height="9.5" rx="2.5"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/></svg>;
