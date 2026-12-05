// Recorded presentations given while at the BBC. Videos live in public/videos/bbc/.

export interface BBCPresentationData {
  id: string;
  title: string;
  event: string;
  /** Presentation date (YYYY-MM-DD). */
  date: string;
  description: string;
  /** Path under public/, e.g. "/videos/bbc/gamifying-retrospection.mp4". */
  video: string;
  /** Runtime, e.g. "3:15". */
  duration: string;
}

/** Newest first. */
export const bbcPresentationsData: BBCPresentationData[] = [
  {
    id: "christmas-social-2026",
    title: "Christmas End-of-Year Wrap-Up 2026",
    event: "BBC iPlayer Christmas Social 2026",
    date: "2026-12-01",
    description:
      "Designed and delivered an in-person presentation covering the work done for Curation Catalogue, interspersed with boat facts for audience retention, and re-recorded with the same script and slides the day after for those who couldn't attend.",
    video: "/videos/bbc/christmas-social-2026.mp4",
    duration: "7:28",
  },
  {
    id: "gamifying-retrospection",
    title: "Gamifying Retrospection",
    event: "Develop BBC 2026",
    date: "2026-06-03",
    description:
      "Designed and delivered an in-person presentation on Gamifying Retrospection to an in-person and online audience of a combined 500 members.",
    video: "/videos/bbc/gamifying-retrospection.mp4",
    duration: "3:15",
  },
];
