// Learning paths, quizzes, Doomsday preparation data, sources, research backlog.

// modules: [entityId, priority('essential'|'recommended'|'optional'), why]
// auto: build modules from productions ('mcu-release' | 'mcu-chrono' | 'all-release')
export const learningPaths = [
  { id: 'path-start-from-zero', title: 'Start from zero', tier: 'minimum', order: 1,
    description: 'Never seen a Marvel movie? Read these concepts and productions in order to understand the main story.',
    why: 'Covers the core characters and the Infinity Stones, then the multiverse ideas that lead into Doomsday.',
    modules: [
      ['con-mcu', 'essential', 'What the MCU is and how it is organized.'],
      ['con-release-vs-story', 'essential', 'Why there are two viewing orders.'],
      ['mov-iron-man', 'essential', 'Where everything started.'],
      ['mov-captain-america-first-avenger', 'recommended', 'Steve Rogers and the Tesseract.'],
      ['mov-avengers', 'essential', 'The team forms; Loki and Thanos appear.'],
      ['con-infinity-stones', 'essential', 'The six Stones that drive the first saga.'],
      ['mov-guardians', 'recommended', 'The cosmic side, Gamora and Nebula.'],
      ['mov-civil-war', 'essential', 'Why the heroes split up.'],
      ['mov-infinity-war', 'essential', 'Thanos wins.'],
      ['mov-endgame', 'essential', 'The heroes undo it at great cost.'],
      ['con-branching-timelines', 'essential', 'The time-travel rules the rest of the saga uses.'],
      ['ser-loki', 'essential', 'The TVA and the birth of the multiverse.'],
      ['con-multiverse', 'essential', 'The multiverse in plain words.'],
      ['mov-no-way-home', 'recommended', 'Other Spider-Man universes cross over.'],
      ['mov-doomsday', 'essential', 'Where this is all heading.'],
    ] },
  { id: 'path-infinity-saga-refresher', title: 'Infinity Saga refresher', tier: 'minimum', order: 2, description: 'The shortest route through Thanos and the Stones.', why: 'For returning viewers who need a quick recap.',
    modules: [['mov-avengers', 'essential', 'Tesseract, scepter, Thanos tease.'], ['mov-guardians', 'recommended', 'Power Stone.'], ['mov-age-of-ultron', 'recommended', 'Mind Stone and Vision.'], ['mov-civil-war', 'essential', 'The split.'], ['mov-ragnarok', 'recommended', 'Leads straight into Infinity War.'], ['mov-infinity-war', 'essential', 'The Snap.'], ['mov-endgame', 'essential', 'The resolution.']] },
  { id: 'path-post-endgame', title: 'Post-Endgame essentials', tier: 'minimum', order: 3, description: 'What changed after Endgame, in the fewest steps.', why: 'Introduces new leaders, the Blip and the multiverse.',
    modules: [['ser-wandavision', 'recommended', 'Wanda\'s grief and power.'], ['ser-falcon-winter-soldier', 'essential', 'Sam becomes Captain America.'], ['ser-loki', 'essential', 'TVA and branching.'], ['mov-no-way-home', 'essential', 'Multiverse crossovers.'], ['mov-multiverse-of-madness', 'recommended', 'Incursions; Earth-838.']] },
  { id: 'path-multiverse-saga', title: 'Multiverse Saga essentials', tier: 'full', order: 4, description: 'The building blocks of the current saga.', why: 'Each step adds a multiverse rule or a Doomsday character.',
    modules: [['ser-loki', 'essential', 'The Sacred Timeline breaks.'], ['ser-what-if', 'optional', 'Alternate realities.'], ['mov-no-way-home', 'essential', 'Other Spider-Man universes.'], ['mov-multiverse-of-madness', 'essential', 'Incursions.'], ['mov-quantumania', 'optional', 'Kang (unresolved thread).'], ['mov-the-marvels', 'optional', 'X-Men universe tease.'], ['mov-deadpool-wolverine', 'recommended', 'TVA and Fox-era characters.'], ['mov-brave-new-world', 'recommended', 'Sam\'s Avengers plan.'], ['mov-thunderbolts', 'essential', 'New Avengers.'], ['mov-fantastic-four-first-steps', 'essential', 'Fantastic Four and Doom tease.']] },
  { id: 'path-loki-tva', title: 'Loki / TVA path', tier: 'minimum', order: 5, description: 'Everything needed to understand the TVA and variants.', why: 'The TVA explains how multiverse stories work.',
    modules: [['mov-thor', 'optional', 'Who Loki is.'], ['mov-avengers', 'essential', 'The 2012 Loki.'], ['mov-endgame', 'essential', 'The escape.'], ['ser-loki', 'essential', 'The full TVA story.'], ['con-sacred-timeline', 'essential', 'Key term.'], ['con-nexus-event', 'recommended', 'Key term.'], ['mov-deadpool-wolverine', 'optional', 'The TVA afterwards.']] },
  { id: 'path-spider-multiverse', title: 'Spider-Man multiverse path', tier: 'full', order: 6, description: 'The three live-action Spider-Men and how they met.', why: 'No Way Home relies on the earlier series.',
    modules: [['mov-spider-man-2002', 'recommended', 'Tobey Maguire\'s origin.'], ['mov-spider-man-2', 'recommended', 'Doctor Octopus.'], ['mov-amazing-spider-man-2', 'recommended', 'Andrew Garfield\'s loss.'], ['mov-homecoming', 'essential', 'Tom Holland\'s Peter.'], ['mov-far-from-home', 'essential', 'Identity revealed.'], ['mov-no-way-home', 'essential', 'They meet.'], ['mov-into-spider-verse', 'optional', 'Separate animated multiverse.']] },
  { id: 'path-xmen-deadpool', title: 'X-Men / Deadpool path', tier: 'full', order: 7, description: 'The Fox X-Men background behind the Doomsday cast announcements.', why: 'Several announced Doomsday actors played these roles.',
    modules: [['mov-x-men', 'essential', 'Xavier, Magneto, Wolverine, Cyclops, Mystique.'], ['mov-x2', 'essential', 'Nightcrawler; Stryker.'], ['mov-first-class', 'recommended', 'Young Charles and Erik.'], ['mov-days-of-future-past', 'recommended', 'Timeline reset.'], ['mov-logan', 'essential', 'Logan\'s death.'], ['mov-deadpool', 'optional', 'Wade\'s origin.'], ['mov-deadpool-wolverine', 'essential', 'Fox world meets the TVA.']] },
  { id: 'path-ff-doom', title: 'Fantastic Four / Doctor Doom path', tier: 'minimum', order: 8, description: 'From the Fox films to First Steps and the Doom tease.', why: 'Doom is the announced Doomsday villain.',
    modules: [['mov-ff-2005', 'optional', 'Earlier Doom portrayal (separate continuity).'], ['mov-fantastic-four-first-steps', 'essential', 'The Earth-828 family.'], ['char-doom-mcu', 'essential', 'What is (and isn\'t) known about Doom.'], ['mov-thunderbolts', 'recommended', 'Credits scene tease.']] },
  { id: 'path-doomsday-minimum', title: 'Doomsday preparation — minimum route', tier: 'minimum', order: 9, description: 'The smallest set to follow Avengers: Doomsday, based on announced cast and on-screen setups.', why: 'Built from the officially announced cast and credits-scene setups only.',
    modules: [['mov-endgame', 'essential', 'End of the previous saga.'], ['ser-loki', 'essential', 'Multiverse rules.'], ['mov-thunderbolts', 'essential', 'New Avengers + FF tease.'], ['mov-fantastic-four-first-steps', 'essential', 'FF + Doom tease.'], ['mov-deadpool-wolverine', 'recommended', 'Fox-era heroes.'], ['mov-brave-new-world', 'recommended', 'Sam\'s Avengers plan.']] },
  { id: 'path-doomsday-full', title: 'Doomsday preparation — full context', tier: 'full', order: 10, description: 'Everything relevant to the announced Doomsday characters.', why: 'Covers each announced actor\'s previous story.',
    modules: [['mov-avengers', 'essential', 'Origins.'], ['mov-infinity-war', 'essential', 'Thanos.'], ['mov-endgame', 'essential', 'Resolution.'], ['mov-black-panther', 'recommended', 'Shuri, M\'Baku.'], ['mov-wakanda-forever', 'recommended', 'Namor; Shuri as Black Panther.'], ['mov-shang-chi', 'recommended', 'Shang-Chi.'], ['mov-ant-man-wasp', 'optional', 'Ghost.'], ['mov-quantumania', 'optional', 'Scott; Kang.'], ['ser-loki', 'essential', 'Loki.'], ['mov-multiverse-of-madness', 'recommended', 'Xavier-838; incursions.'], ['mov-the-marvels', 'optional', 'Beast.'], ['mov-x-men', 'recommended', 'Fox X-Men cast.'], ['mov-deadpool-wolverine', 'recommended', 'Gambit; TVA.'], ['ser-falcon-winter-soldier', 'recommended', 'Sam, Bucky, Walker, Torres.'], ['mov-brave-new-world', 'recommended', 'Sam.'], ['mov-black-widow', 'recommended', 'Yelena, Alexei.'], ['mov-thunderbolts', 'essential', 'Thunderbolts.'], ['mov-fantastic-four-first-steps', 'essential', 'Fantastic Four.']] },
  { id: 'path-mcu-release', title: 'MCU in release order', tier: 'full', order: 11, auto: 'mcu-release', description: 'Every MCU film in this knowledge base, in the order it was released.', why: 'The way audiences experienced the story.' },
  { id: 'path-mcu-chrono', title: 'MCU in chronological order', tier: 'full', order: 12, auto: 'mcu-chrono', description: 'MCU productions in story order (where established). Later placements are approximate.', why: 'Follow events as they happen in-universe.' },
  { id: 'path-full-screen', title: 'Full Marvel screen-universe path', tier: 'full', order: 13, auto: 'all-release', description: 'Every production in the knowledge base across all continuities, by release date.', why: 'For completists. Continuities are labelled on each step.' },
];

// [id, topic, question, options[], answerIndex, explanation, entityId]
export const quizzes = [
  ['q1', 'Infinity Stones', 'Which Stone was inside the Tesseract?', ['Mind', 'Space', 'Power', 'Reality'], 1, 'The Tesseract contains the Space Stone.', 'obj-tesseract'],
  ['q2', 'Infinity Stones', 'Where is the Soul Stone kept?', ['Knowhere', 'Morag', 'Vormir', 'Titan'], 2, 'It is on Vormir, guarded by the Red Skull.', 'obj-soul-stone'],
  ['q3', 'Infinity Stones', 'What is the Aether?', ['A Kree weapon', 'The fluid form of the Reality Stone', "Thor's armor", 'A TVA device'], 1, 'The Aether is the Reality Stone in liquid-like form.', 'obj-aether'],
  ['q4', 'Endgame', 'Who retrieves the Time Stone in 2012?', ['Tony', 'Steve', 'Bruce Banner', 'Scott'], 2, 'The Ancient One gives it to Bruce.', 'mov-endgame'],
  ['q5', 'Endgame', 'Why do Tony and Steve go to 1970?', ['To meet Peggy', 'To get the Tesseract and more Pym Particles', 'To stop HYDRA', 'To find Bucky'], 1, 'They lost the 2012 Tesseract and ran low on Pym Particles.', 'mov-endgame'],
  ['q6', 'Endgame', 'Who snaps everyone back (the Blip)?', ['Tony', 'Thor', 'Bruce', 'Carol'], 2, 'Bruce Banner uses the Nano Gauntlet.', 'evt-blip'],
  ['q7', 'Multiverse', 'Who created the TVA?', ['Kang', 'He Who Remains', 'The Time-Keepers', 'Loki'], 1, 'He Who Remains created it; the Time-Keepers were androids.', 'org-tva'],
  ['q8', 'Multiverse', 'What is an incursion?', ['A Skrull invasion', 'Two universes colliding', 'A TVA prune', 'A time loop'], 1, 'Introduced in Multiverse of Madness.', 'con-incursion'],
  ['q9', 'Multiverse', 'Which universe number is given to Deadpool\'s world?', ['616', '838', '10005', '828'], 2, 'Deadpool & Wolverine labels it Earth-10005.', 'mov-deadpool-wolverine'],
  ['q10', 'Doomsday', 'Who has Marvel announced as Victor von Doom?', ['Pedro Pascal', 'Robert Downey Jr.', 'Tom Hiddleston', 'Chris Evans'], 1, 'Announced at San Diego Comic-Con 2024.', 'char-doom-mcu'],
  ['q11', 'Doomsday', 'Which team are Reed, Sue, Johnny and Ben from in First Steps?', ['Earth-616', 'Earth-838', 'Earth-828', 'Earth-10005'], 2, 'Earth-828 (designation flagged for re-verification in this app).', 'org-fantastic-four'],
  ['q12', 'Objects', 'What is Captain America\'s shield made of?', ['Adamantium', 'Uru', 'Vibranium', 'Steel'], 2, 'Howard Stark made it from vibranium.', 'obj-cap-shield'],
  ['q13', 'Concepts', 'In the MCU, what happens when you change the past?', ['Your present is rewritten', 'A new branch timeline is created', 'Nothing', 'The TVA always fixes it immediately'], 1, 'The Ancient One explains branching in Endgame.', 'con-branching-timelines'],
  ['q14', 'Characters', "Who killed Howard and Maria Stark?", ['Zemo', 'The Winter Soldier', 'Red Skull', 'Obadiah Stane'], 1, 'The brainwashed Bucky Barnes, as revealed in Civil War.', 'evt-starks-murder'],
  ['q15', 'Characters', 'Who is Yelena Belova?', ["Natasha's surrogate sister", "Thor's sister", 'A TVA agent', 'A Skrull'], 0, 'Introduced in Black Widow.', 'char-yelena-belova'],
];

// Avengers: Doomsday cast. status: official | reported | rumour | prediction
// [actor, characterName, characterId, status, announcedOn, sourceId, note]
const OFF = 'src-doomsday-livestream';
const INF = 'Character inferred from the actor\'s previous MCU/Marvel role; the announcement listed actor names.';
export const doomsdayCast = [
  ['Robert Downey Jr.', 'Victor von Doom', 'char-doom-mcu', 'official', '2024-07-27', 'src-sdcc-2024', 'Announced by name as Doom at San Diego Comic-Con.'],
  ['Chris Hemsworth', 'Thor', 'char-thor', 'official', '2025-03-26', OFF, INF],
  ['Vanessa Kirby', 'Sue Storm', 'char-sue-storm', 'official', '2025-03-26', OFF, INF],
  ['Anthony Mackie', 'Sam Wilson', 'char-sam-wilson', 'official', '2025-03-26', OFF, INF],
  ['Sebastian Stan', 'Bucky Barnes', 'char-bucky-barnes', 'official', '2025-03-26', OFF, INF],
  ['Letitia Wright', 'Shuri', 'char-shuri', 'official', '2025-03-26', OFF, INF],
  ['Paul Rudd', 'Scott Lang', 'char-scott-lang', 'official', '2025-03-26', OFF, INF],
  ['Wyatt Russell', 'John Walker', 'char-john-walker', 'official', '2025-03-26', OFF, INF],
  ['Tenoch Huerta Mejía', 'Namor', 'char-namor', 'official', '2025-03-26', OFF, INF],
  ['Ebon Moss-Bachrach', 'Ben Grimm', 'char-ben-grimm', 'official', '2025-03-26', OFF, INF],
  ['Simu Liu', 'Shang-Chi', 'char-shang-chi', 'official', '2025-03-26', OFF, INF],
  ['Florence Pugh', 'Yelena Belova', 'char-yelena-belova', 'official', '2025-03-26', OFF, INF],
  ['Kelsey Grammer', 'Beast', 'char-beast', 'official', '2025-03-26', OFF, INF],
  ['Lewis Pullman', 'Bob / Sentry', 'char-bob-reynolds', 'official', '2025-03-26', OFF, INF],
  ['Danny Ramirez', 'Joaquin Torres', 'char-joaquin-torres', 'official', '2025-03-26', OFF, INF],
  ['Joseph Quinn', 'Johnny Storm', 'char-johnny-storm', 'official', '2025-03-26', OFF, INF],
  ['David Harbour', 'Red Guardian', 'char-alexei-shostakov', 'official', '2025-03-26', OFF, INF],
  ['Winston Duke', "M'Baku", 'char-mbaku', 'official', '2025-03-26', OFF, INF],
  ['Hannah John-Kamen', 'Ghost', 'char-ava-starr', 'official', '2025-03-26', OFF, INF],
  ['Tom Hiddleston', 'Loki', 'char-loki', 'official', '2025-03-26', OFF, INF],
  ['Patrick Stewart', 'Charles Xavier', 'char-charles-xavier', 'official', '2025-03-26', OFF, INF + ' Which version (Fox, Earth-838 or another) is not confirmed.'],
  ['Ian McKellen', 'Magneto', 'char-erik-lehnsherr', 'official', '2025-03-26', OFF, INF + ' Version not confirmed.'],
  ['Alan Cumming', 'Nightcrawler', 'char-kurt-wagner', 'official', '2025-03-26', OFF, INF + ' Version not confirmed.'],
  ['Rebecca Romijn', 'Mystique', 'char-mystique', 'official', '2025-03-26', OFF, INF + ' Version not confirmed.'],
  ['James Marsden', 'Cyclops', 'char-scott-summers', 'official', '2025-03-26', OFF, INF + ' Version not confirmed.'],
  ['Channing Tatum', 'Gambit', 'char-gambit', 'official', '2025-03-26', OFF, INF],
  ['Pedro Pascal', 'Reed Richards', 'char-reed-richards', 'official', '2025-03-26', OFF, INF],
  ['Chris Evans', 'Steve Rogers (reported)', 'char-steve-rogers', 'reported', null, 'src-trade-press', 'Reported by entertainment trade press; not part of the March 2025 official announcement. Needs verification against an official Marvel source.'],
];

export const sources = [
  { id: 'src-marvel-com', title: 'Marvel.com', publisher: 'Marvel Entertainment', url: 'https://www.marvel.com/', category: 'official', official: 1, note: 'Official Marvel website.' },
  { id: 'src-tmdb', title: 'The Movie Database (TMDB)', publisher: 'TMDB', url: 'https://www.themoviedb.org/', category: 'database', official: 0, note: 'Community-built film database; used for metadata and images subject to its API terms.' },
  { id: 'src-doomsday-livestream', title: 'Avengers: Doomsday cast announcement livestream (26 March 2025)', publisher: 'Marvel Entertainment', url: null, category: 'official', official: 1, note: 'Official livestream that revealed actor names on chairs. URL not stored yet — add after verification.' },
  { id: 'src-sdcc-2024', title: 'Marvel Studios Hall H panel, San Diego Comic-Con (27 July 2024)', publisher: 'Marvel Studios', url: null, category: 'official', official: 1, note: 'Robert Downey Jr. revealed as Victor von Doom; the Russo brothers announced as directors. URL not stored yet.' },
  { id: 'src-majors-statement', title: 'Marvel Studios ends work with Jonathan Majors (December 2023)', publisher: 'Reported by major trade press', url: null, category: 'journalism', official: 0, note: 'Widely reported studio decision. Link to a specific report after verification.' },
  { id: 'src-trade-press', title: 'Entertainment trade press reports (unverified in this app)', publisher: 'Various', url: null, category: 'journalism', official: 0, note: 'Placeholder for reported-but-unofficial claims; each claim should get a specific verified link.' },
  { id: 'src-editorial', title: 'Marvel Universe Explorer editorial explanation', publisher: 'This application', url: null, category: 'editorial', official: 0, note: 'Plain-language explanations written for this app, based on the cited productions.' },
];

// [area, title, priority]
export const researchBacklog = [
  ['Episodes', 'Add episode-level records for remaining Disney+ series (Falcon and the Winter Soldier, Hawkeye, Moon Knight, etc.)', 'high'],
  ['Story chapters', 'Add story chapters for Winter Soldier, Age of Ultron, Guardians 1–3, Black Panther, Wakanda Forever, Brave New World, The Marvels, Quantumania', 'high'],
  ['Doomsday', 'Verify and attach official URLs to the March 2025 cast announcement and the SDCC 2024 Doom reveal', 'high'],
  ['Doomsday', 'Verify the Chris Evans report against an official source, or keep it labelled "reported"', 'high'],
  ['Upcoming', 'Record Spider-Man: Brand New Day story details once confirmed released, with verified sources', 'high'],
  ['Universes', 'Verify the on-screen designation "Earth-828" in First Steps', 'normal'],
  ['Objects', 'Verify on-screen references to Uru for Mjolnir and Stormbreaker', 'normal'],
  ['Netflix', 'Document the relationship between Netflix Defenders seasons and Daredevil: Born Again with sourced statements', 'normal'],
  ['Fox X-Men', 'Add chapters for X-Men, X2, Days of Future Past, Logan', 'normal'],
  ['Sony', 'Add records for Morbius, Madame Web and Kraven the Hunter', 'low'],
  ['Legacy', 'Add Blade II, Blade: Trinity, Daredevil (2003), Ghost Rider and the Punisher films', 'low'],
  ['Animation', 'Add What If...? episode records and X-Men \'97 episodes', 'low'],
  ['Media', 'Connect TMDB (with API key) to attach attributed posters; currently illustrations are used', 'normal'],
];

// Pending updates awaiting editorial review (never auto-published).
export const pendingUpdates = [
  { id: 'pu-evans', kind: 'cast-report', title: 'Chris Evans reported in Avengers: Doomsday', detail: 'Reported by trade press; awaiting an official Marvel source before changing status from "reported".', source: 'src-trade-press' },
  { id: 'pu-brand-new-day', kind: 'release', title: 'Spider-Man: Brand New Day — confirm release and add story', detail: 'Scheduled for 31 July 2026. Confirm release status and add sourced story details.', source: null },
];
