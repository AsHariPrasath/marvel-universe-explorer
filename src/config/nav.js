// Single source of truth for navigation, used by the sidebar, mobile menu,
// router and tests.

export const TYPE_META = {
  character: { label: 'Character', plural: 'Characters', path: '/characters', icon: 'User' },
  movie: { label: 'Movie', plural: 'Movies', path: '/movies', icon: 'Film' },
  series: { label: 'Series', plural: 'TV Series', path: '/series', icon: 'Tv' },
  episode: { label: 'Episode', plural: 'Episodes', path: '/episodes', icon: 'ListVideo' },
  universe: { label: 'Universe', plural: 'Universes', path: '/universes', icon: 'Orbit' },
  object: { label: 'Object', plural: 'Objects & Artifacts', path: '/objects', icon: 'Gem' },
  technology: { label: 'Technology', plural: 'Technology & Science', path: '/technology', icon: 'Cpu' },
  power: { label: 'Power', plural: 'Powers & Abilities', path: '/powers', icon: 'Zap' },
  magic: { label: 'Magic', plural: 'Magic & Mysticism', path: '/magic', icon: 'Sparkles' },
  species: { label: 'Species', plural: 'Species & Races', path: '/species', icon: 'Dna' },
  location: { label: 'Location', plural: 'Locations & Worlds', path: '/locations', icon: 'MapPin' },
  organization: { label: 'Organization', plural: 'Organizations', path: '/organizations', icon: 'Building2' },
  team: { label: 'Team', plural: 'Teams & Factions', path: '/teams', icon: 'Users' },
  event: { label: 'Event', plural: 'Events & Battles', path: '/events', icon: 'Swords' },
  concept: { label: 'Concept', plural: 'Concepts Explained', path: '/concepts', icon: 'Lightbulb' },
  theory: { label: 'Theory', plural: 'Fan Theories', path: '/theories', icon: 'MessageCircleQuestion' },
};

export const entityPath = (e) => `/e/${e.id}`;

export const NAV_GROUPS = [
  {
    label: 'Start',
    items: [
      { path: '/', label: 'Home', icon: 'Home' },
      { path: '/search', label: 'Search', icon: 'Search' },
      { path: '/learn', label: 'Learning Paths', icon: 'GraduationCap' },
      { path: '/doomsday', label: 'Doomsday Preparation', icon: 'ShieldAlert' },
    ],
  },
  {
    label: 'Screen',
    items: [
      { path: '/movies', label: 'Movies', icon: 'Film' },
      { path: '/series', label: 'TV Series', icon: 'Tv' },
      { path: '/watch-flow', label: 'Watch Flow Chart', icon: 'Workflow' },
      { path: '/episodes', label: 'Episodes', icon: 'ListVideo' },
      { path: '/stories', label: 'Story Explorer', icon: 'BookOpen' },
      { path: '/cameos', label: 'Cameos & Post-Credits', icon: 'Clapperboard' },
    ],
  },
  {
    label: 'People & groups',
    items: [
      { path: '/characters', label: 'Characters', icon: 'User' },
      { path: '/teams', label: 'Teams & Factions', icon: 'Users' },
      { path: '/organizations', label: 'Organizations', icon: 'Building2' },
      { path: '/species', label: 'Species & Races', icon: 'Dna' },
      { path: '/relationships', label: 'Relationships', icon: 'Network' },
    ],
  },
  {
    label: 'World',
    items: [
      { path: '/universes', label: 'Universes', icon: 'Orbit' },
      { path: '/timelines', label: 'Timelines', icon: 'GitBranch' },
      { path: '/locations', label: 'Locations & Worlds', icon: 'MapPin' },
      { path: '/events', label: 'Events & Battles', icon: 'Swords' },
    ],
  },
  {
    label: 'How it works',
    items: [
      { path: '/objects', label: 'Objects & Infinity Stones', icon: 'Gem' },
      { path: '/technology', label: 'Technology & Science', icon: 'Cpu' },
      { path: '/powers', label: 'Powers & Abilities', icon: 'Zap' },
      { path: '/magic', label: 'Magic & Mysticism', icon: 'Sparkles' },
      { path: '/concepts', label: 'Concepts Explained', icon: 'Lightbulb' },
      { path: '/theories', label: 'Fan Theories', icon: 'MessageCircleQuestion' },
    ],
  },
  {
    label: 'You',
    items: [
      { path: '/progress', label: 'Favorites & Progress', icon: 'Bookmark' },
      { path: '/settings', label: 'Settings', icon: 'Settings' },
      { path: '/coverage', label: 'Content Coverage', icon: 'Gauge' },
      { path: '/admin', label: 'Admin', icon: 'Wrench' },
    ],
  },
];

export const NAV_ITEMS = NAV_GROUPS.flatMap((g) => g.items);

export const MOBILE_TABS = [
  { path: '/', label: 'Home', icon: 'Home' },
  { path: '/search', label: 'Search', icon: 'Search' },
  { path: '/stories', label: 'Stories', icon: 'BookOpen' },
  { path: '/learn', label: 'Learn', icon: 'GraduationCap' },
];

/** Entity list pages: route → list configuration. */
export const LIST_PAGES = {
  '/characters': { type: 'character', title: 'Characters', intro: 'Heroes, villains and supporting players. A version of a character in another universe is listed separately and labelled as a variant.', sorts: ['featured', 'name'] },
  '/movies': { type: 'movie', title: 'Movies', intro: 'Every film in the database, by franchise. Upcoming films show only what has been officially announced.', sorts: ['release', 'chrono', 'name'], kinds: true },
  '/series': { type: 'series', title: 'TV Series', intro: 'Live-action and animated series. Open a series for its seasons and episode guides.', sorts: ['release', 'name'], kinds: true },
  '/teams': { type: 'team', title: 'Teams & Factions', intro: 'Superhero teams and factions, with their membership over time.' },
  '/organizations': { type: 'organization', title: 'Organizations', intro: 'Agencies, militaries, cults and corporations, whether they help the heroes or work against them.' },
  '/species': { type: 'species', title: 'Species & Races', intro: 'Humans, aliens and other beings, with homeworlds and members on screen.' },
  '/locations': { type: 'location', title: 'Locations & Worlds', intro: 'Planets, realms, cities and bases. Each lists the story moments that happen there.' },
  '/events': { type: 'event', title: 'Events & Battles', intro: 'Battles and turning points: what caused them, who was there and what they changed.' },
  '/technology': { type: 'technology', title: 'Technology & Science', intro: 'Fictional technology and experiments. Each entry separates what is shown on screen from what real-world science says.' },
  '/powers': { type: 'power', title: 'Powers & Abilities', intro: 'What each ability does, where it comes from and its limits on screen.' },
  '/magic': { type: 'magic', title: 'Magic & Mysticism', intro: 'Mystic arts, spells and dark magic, with the rules and costs the stories set out.' },
  '/concepts': { type: 'concept', title: 'Concepts Explained', intro: 'The multiverse, variants, Nexus events and other big ideas, explained simply with analogies.' },
  '/theories': { type: 'theory', title: 'Fan Theories', intro: 'Speculation, kept clearly apart from facts. Each theory is labelled and shows the evidence for and against it.', theory: true },
};

/** Every routed page path (for tests and the 404 page). */
export const ROUTES = [...new Set([...NAV_ITEMS.map((n) => n.path), ...Object.keys(LIST_PAGES), '/e/:id', '/learn/:id', '/compare', '/universes', '/timelines', '/relationships', '/objects'])];
