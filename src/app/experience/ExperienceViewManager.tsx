'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import CaretDown from '~/components/icons/CaretDown';

export type ExperienceView = 'work' | 'presentations';
export type PresentationView = 'bbc' | 'ochm';

const WORK_PATH = '/experience/work';

const PRESENTATION_TABS: { id: PresentationView; label: string }[] = [
  { id: 'bbc', label: 'BBC Presentations' },
  { id: 'ochm', label: 'OCHM Appearances' },
];

const PRESENTATION_PATHS: Record<PresentationView, string> = {
  bbc: '/experience/presentations/bbc',
  ochm: '/experience/presentations/ochm',
};

const normalizePathname = (pathname: string | null) => pathname?.replace(/\/+$/, '') ?? '/';

const experienceViewFromPathname = (pathname: string | null): ExperienceView =>
  normalizePathname(pathname).startsWith('/experience/presentations') ? 'presentations' : 'work';

const presentationViewFromPathname = (pathname: string | null): PresentationView => {
  const normalizedPathname = normalizePathname(pathname);

  return (
    PRESENTATION_TABS.find((tab) => PRESENTATION_PATHS[tab.id] === normalizedPathname)?.id ?? 'bbc'
  );
};

const tabClasses = (active: boolean) =>
  `px-6 py-3 text-lg font-semibold transition-colors focus:outline-none 
    ${active
      ? 'text-sky-400 border-b-2 border-sky-400'
      : 'text-slate-400 hover:text-slate-200 border-b-2 border-transparent'
    }
  `;

export const ExperienceViewManager = ({
  workContent,
  presentationContent,
}: {
  workContent: React.ReactNode;
  presentationContent: Record<PresentationView, React.ReactNode>;
}) => {
  const pathname = usePathname();
  const currentView = experienceViewFromPathname(pathname);
  const currentPresentationView = presentationViewFromPathname(pathname);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;

    const onPointerDown = (event: MouseEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) setMenuOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };

    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [menuOpen]);

  const activePresentationLabel = PRESENTATION_TABS.find(
    (tab) => tab.id === currentPresentationView
  )?.label;

  return (
    <div className="py-1 w-full">
      <div className="w-full mb-8 border-b border-slate-700">
        <div className="flex flex-wrap justify-center">
          <Link
            href={WORK_PATH}
            aria-current={currentView === 'work' ? 'page' : undefined}
            className={tabClasses(currentView === 'work')}
          >
            Work Experience
          </Link>

          <div className="relative" ref={menuRef}>
            <button
              onClick={() => setMenuOpen((open) => !open)}
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              className={`${tabClasses(currentView === 'presentations')} flex items-center gap-2`}
            >
              Presentation Experience
              {currentView === 'presentations' && (
                <span className="text-sm font-normal text-slate-400">/ {activePresentationLabel}</span>
              )}
              <span className={`transition-transform ${menuOpen ? 'rotate-180' : ''}`}>
                <CaretDown />
              </span>
            </button>

            {menuOpen && (
              <div
                role="menu"
                className="absolute left-1/2 z-20 mt-1 w-64 -translate-x-1/2 overflow-hidden rounded-xl border-2 border-slate-500 bg-slate-800 shadow-lg"
              >
                {PRESENTATION_TABS.map((tab) => (
                  <Link
                    key={tab.id}
                    href={PRESENTATION_PATHS[tab.id]}
                    role="menuitem"
                    onClick={() => setMenuOpen(false)}
                    className={`block w-full px-4 py-3 text-left text-base transition-colors focus:outline-none 
                      ${currentView === 'presentations' && currentPresentationView === tab.id
                        ? 'bg-slate-700 text-sky-400'
                        : 'text-slate-300 hover:bg-slate-700 hover:text-slate-100'
                      }
                    `}
                  >
                    {tab.label}
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {currentView === 'work' && workContent}
      {currentView === 'presentations' && presentationContent[currentPresentationView]}
    </div>
  );
};
