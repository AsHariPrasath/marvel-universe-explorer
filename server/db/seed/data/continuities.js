// Screen continuities. These are kept strictly separate; crossovers are only
// recorded as explicit `crossover` / `variant-of` connections with a source.
export const continuities = [
  {
    id: 'mcu',
    name: 'Marvel Cinematic Universe (Sacred Timeline)',
    short: 'MCU',
    kind: 'live-action shared universe',
    color: '#e23636',
    designation: 'Earth-616',
    designation_note:
      'Doctor Strange in the Multiverse of Madness labels the main MCU universe "Earth-616" on screen. Deadpool & Wolverine places it on the TVA\'s Sacred Timeline.',
    description:
      'The interconnected Marvel Studios films and Disney+ series that began with Iron Man (2008). The main storyline of the Infinity Saga and the Multiverse Saga.',
  },
  {
    id: 'mcu-multiverse',
    name: 'MCU Multiverse (alternate universes & branches)',
    short: 'MCU Multiverse',
    kind: 'branching realities',
    color: '#8b5cf6',
    designation: 'Various (e.g. Earth-838)',
    designation_note:
      'Alternate universes reached by MCU characters (e.g. Earth-838 in Multiverse of Madness) and branch timelines created in Loki and Avengers: Endgame.',
    description:
      'Alternate universes and branched timelines that exist alongside the main MCU, including the What If...? realities and Earth-838.',
  },
  {
    id: 'earth-828',
    name: 'Fantastic Four: First Steps universe',
    short: 'Earth-828',
    kind: 'live-action separate universe',
    color: '#0284c7',
    designation: 'Earth-828',
    designation_note:
      'Widely reported as Earth-828. Kept as needs-review until the on-screen designation is checked against an official source.',
    description:
      'The retro-futurist universe of The Fantastic Four: First Steps (2025). It is separate from the main MCU universe.',
  },
  {
    id: 'fox-xmen',
    name: '20th Century Fox X-Men films',
    short: 'Fox X-Men',
    kind: 'live-action separate universe',
    color: '#ca8a04',
    designation: 'Earth-10005 (Deadpool & Wolverine)',
    designation_note:
      "Deadpool & Wolverine labels Deadpool's universe Earth-10005. The Fox X-Men film chronology is itself altered by Days of Future Past, so treat it as one universe with a rewritten timeline.",
    description:
      'The X-Men, Wolverine and Deadpool films produced by 20th Century Fox from 2000 to 2020, which connect to the MCU through Deadpool & Wolverine (2024).',
  },
  {
    id: 'fox-ff',
    name: 'Fox Fantastic Four films',
    short: 'Fox FF',
    kind: 'live-action separate universes',
    color: '#2563eb',
    designation: null,
    designation_note:
      'The 2005/2007 films and the 2015 reboot are separate continuities from each other; they are grouped here for browsing only.',
    description: 'The Fantastic Four films released by 20th Century Fox in 2005, 2007 and 2015.',
  },
  {
    id: 'raimi',
    name: 'Sam Raimi Spider-Man trilogy',
    short: 'Raimi',
    kind: 'live-action separate universe',
    color: '#ef4444',
    designation: null,
    designation_note: 'Connected to the MCU on screen through Spider-Man: No Way Home (2021).',
    description: 'Spider-Man (2002), Spider-Man 2 (2004) and Spider-Man 3 (2007), starring Tobey Maguire.',
  },
  {
    id: 'webb',
    name: 'The Amazing Spider-Man films',
    short: 'Webb',
    kind: 'live-action separate universe',
    color: '#3b82f6',
    designation: null,
    designation_note: 'Connected to the MCU on screen through Spider-Man: No Way Home (2021).',
    description: 'The Amazing Spider-Man (2012) and The Amazing Spider-Man 2 (2014), starring Andrew Garfield.',
  },
  {
    id: 'ssu',
    name: "Sony's Spider-Man Universe",
    short: 'SSU',
    kind: 'live-action separate universe',
    color: '#737373',
    designation: null,
    designation_note:
      'Venom: Let There Be Carnage and Spider-Man: No Way Home show Eddie Brock briefly pulled into the MCU and sent back.',
    description: 'Sony Pictures films built around Spider-Man characters, such as the Venom trilogy, Morbius and Kraven the Hunter.',
  },
  {
    id: 'spider-verse',
    name: 'Spider-Verse animated films',
    short: 'Spider-Verse',
    kind: 'animated multiverse',
    color: '#ec4899',
    designation: 'Earth-1610 (Miles), Earth-65 (Gwen) and others',
    designation_note: 'Universe numbers are stated on screen in Across the Spider-Verse.',
    description: 'Sony Pictures Animation films following Miles Morales: Into the Spider-Verse (2018) and Across the Spider-Verse (2023).',
  },
  {
    id: 'netflix',
    name: 'Marvel Television — Netflix series',
    short: 'Netflix',
    kind: 'live-action series',
    color: '#b91c1c',
    designation: null,
    designation_note:
      'Daredevil: Born Again (2025) brings Matt Murdock and Wilson Fisk into the MCU with the same actors. How strictly the Netflix seasons count as MCU history has not been spelled out on screen, so it is tracked separately.',
    description: 'Daredevil, Jessica Jones, Luke Cage, Iron Fist, The Defenders and The Punisher (2015–2019).',
  },
  {
    id: 'xmen-animated',
    name: 'X-Men animated continuity',
    short: "X-Men '97",
    kind: 'animated series',
    color: '#d97706',
    designation: null,
    designation_note: "X-Men '97 continues the 1992 X-Men: The Animated Series.",
    description: "X-Men: The Animated Series (1992–1997) and its revival X-Men '97 (2024).",
  },
  {
    id: 'blade-trilogy',
    name: 'Blade trilogy (New Line)',
    short: 'Blade',
    kind: 'live-action separate universe',
    color: '#71717a',
    designation: null,
    designation_note: "Wesley Snipes' Blade appears in Deadpool & Wolverine (2024) in the Void.",
    description: 'Blade (1998), Blade II (2002) and Blade: Trinity (2004), starring Wesley Snipes.',
  },
];
