'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import CaretDown from '~/components/icons/CaretDown';

export type ProjectView = 'modding' | 'web' | 'steam' | 'lichess' | 'legacy';
export type LegacyView = 'planetminecraft' | 'youtube' | 'music';

const PROJECT_TABS: { id: Exclude<ProjectView, 'legacy'>; label: string }[] = [
  { id: 'modding', label: 'Modding Projects' },
  { id: 'web', label: 'Web Projects' },
  { id: 'steam', label: 'Steam Completion' },
  { id: 'lichess', label: 'Lichess Stats' },
];

const LEGACY_TABS: { id: LegacyView; label: string }[] = [
  { id: 'music', label: 'Music (JWolf)' },
  { id: 'planetminecraft', label: 'PlanetMinecraft' },
  { id: 'youtube', label: 'YouTube (JWolfCrafter)' },
];

const PROJECT_PATHS: Record<Exclude<ProjectView, 'legacy'>, string> = {
  modding: '/projects/modding',
  web: '/projects/web',
  steam: '/projects/steam',
  lichess: '/projects/lichess',
};

const LEGACY_PATHS: Record<LegacyView, string> = {
  planetminecraft: '/projects/legacy/planetminecraft',
  youtube: '/projects/legacy/youtube',
  music: '/projects/legacy/music',
};

const normalizePathname = (pathname: string | null) => pathname?.replace(/\/+$/, '') ?? '/';

const projectViewFromPathname = (pathname: string | null): ProjectView => {
  const normalizedPathname = normalizePathname(pathname);

  if (normalizedPathname === '/projects/web') return 'web';
  if (normalizedPathname === '/projects/steam') return 'steam';
  if (normalizedPathname === '/projects/lichess') return 'lichess';
  if (normalizedPathname.startsWith('/projects/legacy/')) return 'legacy';
  return 'modding';
};

const legacyViewFromPathname = (pathname: string | null): LegacyView => {
  const normalizedPathname = normalizePathname(pathname);

  return (
    LEGACY_TABS.find((tab) => LEGACY_PATHS[tab.id] === normalizedPathname)?.id ?? 'planetminecraft'
  );
};

const tabClasses = (active: boolean) =>
  `px-6 py-3 text-lg font-semibold transition-colors focus:outline-none 
    ${active
      ? 'text-sky-400 border-b-2 border-sky-400'
      : 'text-slate-400 hover:text-slate-200 border-b-2 border-transparent'
    }
  `;

export const ProjectViewManager = ({
  moddingContent,
  webContent,
  steamContent,
  lichessContent,
  legacyContent,
}: {
  moddingContent: React.ReactNode;
  webContent: React.ReactNode;
  steamContent: React.ReactNode;
  lichessContent: React.ReactNode;
  legacyContent: Record<LegacyView, React.ReactNode>;
}) => {
  const pathname = usePathname();
  const currentView = projectViewFromPathname(pathname);
  const currentLegacyView = legacyViewFromPathname(pathname);
  const [legacyMenuOpen, setLegacyMenuOpen] = useState(false);
  const legacyMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!legacyMenuOpen) return;

    const onPointerDown = (event: MouseEvent) => {
      if (!legacyMenuRef.current?.contains(event.target as Node)) setLegacyMenuOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setLegacyMenuOpen(false);
    };

    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [legacyMenuOpen]);

  const activeLegacyLabel = LEGACY_TABS.find((tab) => tab.id === currentLegacyView)?.label;

  return (
    <div className="py-1 w-full">
      <div className="w-full mb-8 border-b border-slate-700">
        <div className="flex flex-wrap justify-center">
          {PROJECT_TABS.map((tab) => (
            <Link
              key={tab.id}
              href={PROJECT_PATHS[tab.id]}
              aria-current={currentView === tab.id ? 'page' : undefined}
              className={tabClasses(currentView === tab.id)}
            >
              {tab.label}
            </Link>
          ))}

          <div className="relative" ref={legacyMenuRef}>
            <button
              onClick={() => setLegacyMenuOpen((open) => !open)}
              aria-haspopup="menu"
              aria-expanded={legacyMenuOpen}
              className={`${tabClasses(currentView === 'legacy')} flex items-center gap-2`}
            >
              Legacy Projects
              {currentView === 'legacy' && (
                <span className="text-sm font-normal text-slate-400">/ {activeLegacyLabel}</span>
              )}
              <span className={`transition-transform ${legacyMenuOpen ? 'rotate-180' : ''}`}>
                <CaretDown />
              </span>
            </button>

            {legacyMenuOpen && (
              <div
                role="menu"
                className="absolute left-1/2 z-20 mt-1 w-64 -translate-x-1/2 overflow-hidden rounded-xl border-2 border-slate-500 bg-slate-800 shadow-lg"
              >
                {LEGACY_TABS.map((tab) => (
                  <Link
                    key={tab.id}
                    href={LEGACY_PATHS[tab.id]}
                    role="menuitem"
                    onClick={() => setLegacyMenuOpen(false)}
                    className={`block w-full px-4 py-3 text-left text-base transition-colors focus:outline-none 
                      ${currentView === 'legacy' && currentLegacyView === tab.id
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

      {currentView === 'modding' && moddingContent}
      {currentView === 'web' && webContent}
      {currentView === 'steam' && steamContent}
      {currentView === 'lichess' && lichessContent}
      {currentView === 'legacy' && legacyContent[currentLegacyView]}
    </div>
  );
};
