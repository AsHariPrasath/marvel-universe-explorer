// Movies, series, seasons and episodes.
// Release dates are US theatrical / streaming premiere dates. `chrono` is the
// in-universe viewing order (MCU only) and `year` an approximate story year;
// post-Endgame MCU years are approximate and flagged as such in the UI.
// `marvel` = marvel.com movie slug, `wiki` = Wikipedia article title. Both become
// candidate external links that the link checker must confirm before they are shown.

const M = (id, name, cont, release, runtime, director, x = {}) => ({
  id,
  name,
  cont,
  kind: 'movie',
  release,
  runtime,
  director,
  status: 'released',
  ...x,
});

export const movies = [
  // ---------------- MCU: Infinity Saga ----------------
  M('mov-iron-man', 'Iron Man', 'mcu', '2008-05-02', 126, 'Jon Favreau', {
    phase: 'Phase One', saga: 'Infinity Saga', year: 2008, chrono: 3, period: 'Around 2008–2010 (MCU placements vary)',
    marvel: 'iron-man', wiki: 'Iron_Man_(2008_film)', featured: 1,
    summary: 'Weapons maker Tony Stark is kidnapped, builds an armored suit to escape, and decides to become Iron Man. The film that launched the MCU.',
  }),
  M('mov-incredible-hulk', 'The Incredible Hulk', 'mcu', '2008-06-13', 112, 'Louis Leterrier', {
    phase: 'Phase One', saga: 'Infinity Saga', year: 2010, chrono: 5, wiki: 'The_Incredible_Hulk_(film)', marvel: 'the-incredible-hulk',
    summary: 'Bruce Banner hides from General Thaddeus Ross while searching for a cure for the gamma condition that turns him into the Hulk.',
  }),
  M('mov-iron-man-2', 'Iron Man 2', 'mcu', '2010-05-07', 124, 'Jon Favreau', {
    phase: 'Phase One', saga: 'Infinity Saga', year: 2010, chrono: 4, wiki: 'Iron_Man_2', marvel: 'iron-man-2',
    summary: "Tony's arc reactor is poisoning him while rivals copy his technology. Introduces Natasha Romanoff and expands S.H.I.E.L.D.",
  }),
  M('mov-thor', 'Thor', 'mcu', '2011-05-06', 115, 'Kenneth Branagh', {
    phase: 'Phase One', saga: 'Infinity Saga', year: 2010, chrono: 6, wiki: 'Thor_(film)', marvel: 'thor',
    summary: 'Odin banishes his arrogant son Thor to Earth without his hammer, while Loki schemes on Asgard.',
  }),
  M('mov-captain-america-first-avenger', 'Captain America: The First Avenger', 'mcu', '2011-07-22', 124, 'Joe Johnston', {
    phase: 'Phase One', saga: 'Infinity Saga', year: 1942, chrono: 1, period: '1942–1945, with a present-day ending',
    wiki: 'Captain_America:_The_First_Avenger', marvel: 'captain-america-the-first-avenger', featured: 1,
    summary: 'In World War II, Steve Rogers becomes a super-soldier and fights HYDRA and the Red Skull, who has seized the Tesseract.',
  }),
  M('mov-avengers', 'The Avengers', 'mcu', '2012-05-04', 143, 'Joss Whedon', {
    phase: 'Phase One', saga: 'Infinity Saga', year: 2012, chrono: 7, period: '2012', wiki: 'The_Avengers_(2012_film)', marvel: 'the-avengers', featured: 1,
    summary: 'Nick Fury assembles Earth\'s heroes to stop Loki, who uses the Tesseract to open a portal for a Chitauri invasion of New York.',
  }),
  M('mov-iron-man-3', 'Iron Man 3', 'mcu', '2013-05-03', 130, 'Shane Black', {
    phase: 'Phase Two', saga: 'Infinity Saga', year: 2012, chrono: 9, wiki: 'Iron_Man_3', marvel: 'iron-man-3',
    summary: 'Struggling after New York, Tony faces the "Mandarin" and Aldrich Killian\'s Extremis program.',
  }),
  M('mov-thor-dark-world', 'Thor: The Dark World', 'mcu', '2013-11-08', 112, 'Alan Taylor', {
    phase: 'Phase Two', saga: 'Infinity Saga', year: 2013, chrono: 8, period: '2013', wiki: 'Thor:_The_Dark_World', marvel: 'thor-the-dark-world',
    summary: 'Jane Foster absorbs the Aether (the Reality Stone) and the Dark Elf Malekith returns to claim it.',
  }),
  M('mov-winter-soldier', 'Captain America: The Winter Soldier', 'mcu', '2014-04-04', 136, 'Anthony and Joe Russo', {
    phase: 'Phase Two', saga: 'Infinity Saga', year: 2014, chrono: 10, period: '2014', wiki: 'Captain_America:_The_Winter_Soldier', marvel: 'captain-america-the-winter-soldier',
    summary: 'Steve uncovers HYDRA hidden inside S.H.I.E.L.D. and discovers the Winter Soldier is his old friend Bucky Barnes.',
  }),
  M('mov-guardians', 'Guardians of the Galaxy', 'mcu', '2014-08-01', 121, 'James Gunn', {
    phase: 'Phase Two', saga: 'Infinity Saga', year: 2014, chrono: 11, period: '2014', wiki: 'Guardians_of_the_Galaxy_(film)', marvel: 'guardians-of-the-galaxy',
    summary: 'A team of outlaws forms around a mysterious Orb that holds the Power Stone, wanted by Ronan the Accuser.',
  }),
  M('mov-guardians-2', 'Guardians of the Galaxy Vol. 2', 'mcu', '2017-05-05', 136, 'James Gunn', {
    phase: 'Phase Three', saga: 'Infinity Saga', year: 2014, chrono: 12, wiki: 'Guardians_of_the_Galaxy_Vol._2', marvel: 'guardians-of-the-galaxy-vol-2',
    summary: "Peter Quill meets his father Ego, a Celestial-level being with a dangerous plan.",
  }),
  M('mov-age-of-ultron', 'Avengers: Age of Ultron', 'mcu', '2015-05-01', 141, 'Joss Whedon', {
    phase: 'Phase Two', saga: 'Infinity Saga', year: 2015, chrono: 13, period: '2015', wiki: 'Avengers:_Age_of_Ultron', marvel: 'avengers-age-of-ultron',
    summary: 'Tony and Bruce create Ultron using the Mind Stone; the AI turns on humanity, and Vision is born.',
  }),
  M('mov-ant-man', 'Ant-Man', 'mcu', '2015-07-17', 117, 'Peyton Reed', {
    phase: 'Phase Two', saga: 'Infinity Saga', year: 2015, chrono: 14, wiki: 'Ant-Man_(film)', marvel: 'ant-man',
    summary: 'Ex-con Scott Lang inherits Hank Pym\'s shrinking suit, powered by Pym Particles.',
  }),
  M('mov-civil-war', 'Captain America: Civil War', 'mcu', '2016-05-06', 147, 'Anthony and Joe Russo', {
    phase: 'Phase Three', saga: 'Infinity Saga', year: 2016, chrono: 15, period: '2016', wiki: 'Captain_America:_Civil_War', marvel: 'captain-america-civil-war',
    summary: 'The Sokovia Accords split the Avengers, while Zemo manipulates them with a secret about Tony\'s parents.',
  }),
  M('mov-black-widow', 'Black Widow', 'mcu', '2021-07-09', 134, 'Cate Shortland', {
    phase: 'Phase Four', saga: 'Multiverse Saga', year: 2016, chrono: 16, wiki: 'Black_Widow_(2021_film)', marvel: 'black-widow',
    summary: 'On the run after Civil War, Natasha reunites with her surrogate family and confronts the Red Room. Introduces Yelena Belova.',
  }),
  M('mov-homecoming', 'Spider-Man: Homecoming', 'mcu', '2017-07-07', 133, 'Jon Watts', {
    phase: 'Phase Three', saga: 'Infinity Saga', year: 2016, chrono: 17, wiki: 'Spider-Man:_Homecoming', marvel: 'spider-man-homecoming',
    summary: 'Peter Parker balances high school with being Spider-Man under Tony Stark\'s mentorship, and faces the Vulture.',
  }),
  M('mov-doctor-strange', 'Doctor Strange', 'mcu', '2016-11-04', 115, 'Scott Derrickson', {
    phase: 'Phase Three', saga: 'Infinity Saga', year: 2016, chrono: 18, wiki: 'Doctor_Strange_(2016_film)', marvel: 'doctor-strange',
    summary: 'A surgeon whose hands are ruined learns the mystic arts at Kamar-Taj and becomes guardian of the Time Stone.',
  }),
  M('mov-black-panther', 'Black Panther', 'mcu', '2018-02-16', 134, 'Ryan Coogler', {
    phase: 'Phase Three', saga: 'Infinity Saga', year: 2016, chrono: 19, wiki: 'Black_Panther_(film)', marvel: 'black-panther',
    summary: "T'Challa becomes king of Wakanda and is challenged by Erik Killmonger over Wakanda's hidden vibranium wealth.",
  }),
  M('mov-ragnarok', 'Thor: Ragnarok', 'mcu', '2017-11-03', 130, 'Taika Waititi', {
    phase: 'Phase Three', saga: 'Infinity Saga', year: 2017, chrono: 20, wiki: 'Thor:_Ragnarok', marvel: 'thor-ragnarok',
    summary: 'Thor loses Mjolnir to his sister Hela, escapes Sakaar with the Hulk, and Asgard is destroyed.',
  }),
  M('mov-ant-man-wasp', 'Ant-Man and the Wasp', 'mcu', '2018-07-06', 118, 'Peyton Reed', {
    phase: 'Phase Three', saga: 'Infinity Saga', year: 2018, chrono: 21, wiki: 'Ant-Man_and_the_Wasp', marvel: 'ant-man-and-the-wasp',
    summary: 'Scott helps Hope and Hank rescue Janet van Dyne from the Quantum Realm. Its mid-credits scene ties into the Snap.',
  }),
  M('mov-infinity-war', 'Avengers: Infinity War', 'mcu', '2018-04-27', 149, 'Anthony and Joe Russo', {
    phase: 'Phase Three', saga: 'Infinity Saga', year: 2018, chrono: 22, period: '2018', wiki: 'Avengers:_Infinity_War', marvel: 'avengers-infinity-war', featured: 1,
    summary: 'Thanos collects all six Infinity Stones and wipes out half of all life with a snap.',
    doom: 'The Russo brothers directed Infinity War and Endgame and are announced as directors of Avengers: Doomsday.',
  }),
  M('mov-captain-marvel', 'Captain Marvel', 'mcu', '2019-03-08', 123, 'Anna Boden and Ryan Fleck', {
    phase: 'Phase Three', saga: 'Infinity Saga', year: 1995, chrono: 2, period: '1995', wiki: 'Captain_Marvel_(film)', marvel: 'captain-marvel',
    summary: 'In 1995, Kree warrior Vers discovers she is Carol Danvers, a human pilot empowered by the Tesseract\'s energy.',
  }),
  M('mov-endgame', 'Avengers: Endgame', 'mcu', '2019-04-26', 181, 'Anthony and Joe Russo', {
    phase: 'Phase Three', saga: 'Infinity Saga', year: 2023, chrono: 23, period: '2018, then a five-year jump to 2023 (plus time-heist trips to 1970, 2012, 2013 and 2014)',
    wiki: 'Avengers:_Endgame', marvel: 'avengers-endgame', featured: 1,
    summary: 'Five years after the Snap, the surviving Avengers travel through time to collect the Stones and undo Thanos\' destruction.',
    doom: 'Endgame resolves Tony Stark\'s and Steve Rogers\' stories, and its time heist creates the Loki variant behind the TVA storyline.',
  }),
  M('mov-far-from-home', 'Spider-Man: Far From Home', 'mcu', '2019-07-02', 129, 'Jon Watts', {
    phase: 'Phase Three', saga: 'Infinity Saga', year: 2024, chrono: 30, wiki: 'Spider-Man:_Far_From_Home', marvel: 'spider-man-far-from-home',
    summary: 'Grieving Tony, Peter faces Mysterio in Europe; the ending exposes his identity to the world.',
  }),
  // ---------------- MCU: Multiverse Saga ----------------
  M('mov-shang-chi', 'Shang-Chi and the Legend of the Ten Rings', 'mcu', '2021-09-03', 132, 'Destin Daniel Cretton', {
    phase: 'Phase Four', saga: 'Multiverse Saga', year: 2024, chrono: 27, wiki: 'Shang-Chi_and_the_Legend_of_the_Ten_Rings', marvel: 'shang-chi-and-the-legend-of-the-ten-rings',
    summary: 'Shang-Chi confronts his father Wenwu, the centuries-old leader of the Ten Rings.',
    doom: 'Simu Liu (Shang-Chi) is in the officially announced Avengers: Doomsday cast.',
  }),
  M('mov-eternals', 'Eternals', 'mcu', '2021-11-05', 156, 'Chloé Zhao', {
    phase: 'Phase Four', saga: 'Multiverse Saga', year: 2024, chrono: 29, wiki: 'Eternals_(film)', marvel: 'eternals',
    summary: 'Ancient beings created by the Celestials learn that Earth is meant to hatch a new Celestial, Tiamut.',
  }),
  M('mov-no-way-home', 'Spider-Man: No Way Home', 'mcu', '2021-12-17', 148, 'Jon Watts', {
    phase: 'Phase Four', saga: 'Multiverse Saga', year: 2024, chrono: 31, wiki: 'Spider-Man:_No_Way_Home', marvel: 'spider-man-no-way-home', featured: 1,
    summary: "A spell to make the world forget Peter Parker breaks open the multiverse, drawing in villains and two other Spider-Men.",
  }),
  M('mov-multiverse-of-madness', 'Doctor Strange in the Multiverse of Madness', 'mcu', '2022-05-06', 126, 'Sam Raimi', {
    phase: 'Phase Four', saga: 'Multiverse Saga', year: 2024, chrono: 34, wiki: 'Doctor_Strange_in_the_Multiverse_of_Madness', marvel: 'doctor-strange-in-the-multiverse-of-madness',
    summary: 'Strange protects America Chavez from a Darkhold-corrupted Wanda and visits Earth-838, where he learns about incursions.',
    doom: 'Introduces incursions and features an Earth-838 Charles Xavier played by Patrick Stewart, who is in the announced Doomsday cast.',
  }),
  M('mov-love-and-thunder', 'Thor: Love and Thunder', 'mcu', '2022-07-08', 119, 'Taika Waititi', {
    phase: 'Phase Four', saga: 'Multiverse Saga', year: 2025, chrono: 36, wiki: 'Thor:_Love_and_Thunder', marvel: 'thor-love-and-thunder',
    summary: 'Thor reunites with Jane Foster, now wielding a rebuilt Mjolnir, to stop Gorr the God Butcher.',
  }),
  M('mov-wakanda-forever', 'Black Panther: Wakanda Forever', 'mcu', '2022-11-11', 161, 'Ryan Coogler', {
    phase: 'Phase Four', saga: 'Multiverse Saga', year: 2025, chrono: 37, wiki: 'Black_Panther:_Wakanda_Forever', marvel: 'black-panther-wakanda-forever',
    summary: "After T'Challa's death, Wakanda clashes with Namor's underwater kingdom Talokan, and Shuri becomes Black Panther.",
  }),
  M('mov-quantumania', 'Ant-Man and the Wasp: Quantumania', 'mcu', '2023-02-17', 125, 'Peyton Reed', {
    phase: 'Phase Five', saga: 'Multiverse Saga', year: 2025, chrono: 38, wiki: 'Ant-Man_and_the_Wasp:_Quantumania', marvel: 'ant-man-and-the-wasp-quantumania',
    summary: 'The Lang and Pym families are pulled into the Quantum Realm, where an exiled Kang variant is imprisoned.',
  }),
  M('mov-guardians-3', 'Guardians of the Galaxy Vol. 3', 'mcu', '2023-05-05', 150, 'James Gunn', {
    phase: 'Phase Five', saga: 'Multiverse Saga', year: 2026, chrono: 40, wiki: 'Guardians_of_the_Galaxy_Vol._3', marvel: 'guardians-of-the-galaxy-volume-3',
    summary: "The Guardians race to save Rocket and confront the High Evolutionary, who created him.",
  }),
  M('mov-the-marvels', 'The Marvels', 'mcu', '2023-11-10', 105, 'Nia DaCosta', {
    phase: 'Phase Five', saga: 'Multiverse Saga', year: 2026, chrono: 41, wiki: 'The_Marvels', marvel: 'the-marvels',
    summary: 'Carol Danvers, Monica Rambeau and Kamala Khan swap places whenever they use their powers. A post-credits scene reaches an X-Men universe.',
    doom: "Its post-credits scene shows Kelsey Grammer as Beast; Grammer is in the announced Doomsday cast.",
  }),
  M('mov-deadpool-wolverine', 'Deadpool & Wolverine', 'mcu', '2024-07-26', 128, 'Shawn Levy', {
    phase: 'Phase Five', saga: 'Multiverse Saga', year: 2024, chrono: 33, period: 'Set mainly in Earth-10005 and the Void, six years after Deadpool 2',
    wiki: 'Deadpool_%26_Wolverine', marvel: 'deadpool-and-wolverine', featured: 1,
    summary: "The TVA plans to erase Deadpool's universe; Wade recruits a Wolverine variant and they are dumped in the Void.",
    doom: 'Brings Fox X-Men-era characters into the MCU story via the TVA. Channing Tatum (Gambit here) is in the announced Doomsday cast.',
  }),
  M('mov-brave-new-world', 'Captain America: Brave New World', 'mcu', '2025-02-14', 118, 'Julius Onah', {
    phase: 'Phase Five', saga: 'Multiverse Saga', year: 2027, chrono: 42, wiki: 'Captain_America:_Brave_New_World', marvel: 'captain-america-brave-new-world',
    summary: 'Sam Wilson, now Captain America, is caught in a conspiracy around President Thaddeus Ross and adamantium from Celestial Island.',
    doom: 'Anthony Mackie (Sam Wilson) and Danny Ramirez (Joaquin Torres) are in the announced Doomsday cast.',
  }),
  M('mov-thunderbolts', 'Thunderbolts*', 'mcu', '2025-05-02', 127, 'Jake Schreier', {
    phase: 'Phase Five', saga: 'Multiverse Saga', year: 2027, chrono: 43, wiki: 'Thunderbolts*', marvel: 'thunderbolts', featured: 1,
    summary: "A team of antiheroes is set up by Valentina Allegra de Fontaine, and faces Bob — the Sentry — and his dark side, the Void.",
    doom: 'Much of this team (Pugh, Stan, Harbour, John-Kamen, Russell, Pullman) is in the announced Doomsday cast.',
  }),
  M('mov-fantastic-four-first-steps', 'The Fantastic Four: First Steps', 'earth-828', '2025-07-25', 115, 'Matt Shakman', {
    phase: 'Phase Six', saga: 'Multiverse Saga', year: 1964, period: 'A retro-futurist 1960s-style world', wiki: 'The_Fantastic_Four:_First_Steps', marvel: 'the-fantastic-four-first-steps', featured: 1,
    summary: "Earth-828's Fantastic Four face Galactus and the Silver Surfer while Sue and Reed's son Franklin is born.",
    doom: 'Pedro Pascal, Vanessa Kirby, Joseph Quinn and Ebon Moss-Bachrach are in the announced Doomsday cast. A credits scene teases Doctor Doom.',
  }),
  // Upcoming / scheduled
  M('mov-brand-new-day', 'Spider-Man: Brand New Day', 'mcu', '2026-07-31', null, 'Destin Daniel Cretton', {
    phase: 'Phase Six', saga: 'Multiverse Saga', status: 'scheduled', wiki: 'Spider-Man:_Brand_New_Day', fact: 'announced', verify: 'needs-review',
    summary: 'Announced fourth Tom Holland Spider-Man film. Its story is not yet recorded in this knowledge base; release status needs re-verification.',
  }),
  M('mov-doomsday', 'Avengers: Doomsday', 'mcu', '2026-12-18', null, 'Anthony and Joe Russo', {
    phase: 'Phase Six', saga: 'Multiverse Saga', status: 'upcoming', wiki: 'Avengers:_Doomsday', marvel: 'avengers-doomsday', fact: 'announced', featured: 1,
    summary: 'Announced Avengers film with Robert Downey Jr. as Victor von Doom. Story details have not been shown on screen; see the Doomsday Preparation Center.',
    doom: 'This is the target film of the preparation center.',
  }),
  M('mov-secret-wars', 'Avengers: Secret Wars', 'mcu', '2027-12-17', null, 'Anthony and Joe Russo', {
    phase: 'Phase Six', saga: 'Multiverse Saga', status: 'upcoming', wiki: 'Avengers:_Secret_Wars', fact: 'announced',
    summary: 'Announced follow-up to Avengers: Doomsday and planned conclusion of the Multiverse Saga. No story details are confirmed on screen.',
  }),

  // ---------------- Fox X-Men ----------------
  M('mov-x-men', 'X-Men', 'fox-xmen', '2000-07-14', 104, 'Bryan Singer', { year: 2000, wiki: 'X-Men_(film)', summary: 'Wolverine and Rogue are drawn into the conflict between Professor X\'s X-Men and Magneto\'s Brotherhood.' }),
  M('mov-x2', 'X2', 'fox-xmen', '2003-05-02', 134, 'Bryan Singer', { year: 2003, wiki: 'X2_(film)', summary: 'William Stryker attacks the X-Mansion; Wolverine learns more about the program that bonded adamantium to his skeleton.' }),
  M('mov-last-stand', 'X-Men: The Last Stand', 'fox-xmen', '2006-05-26', 104, 'Brett Ratner', { year: 2006, wiki: 'X-Men:_The_Last_Stand', summary: 'A mutant "cure" divides mutants, and Jean Grey returns as the Phoenix.' }),
  M('mov-origins-wolverine', 'X-Men Origins: Wolverine', 'fox-xmen', '2009-05-01', 107, 'Gavin Hood', { year: 1979, wiki: 'X-Men_Origins:_Wolverine', summary: 'Logan\'s past with his brother Victor and the Weapon X program that gave him an adamantium skeleton.' }),
  M('mov-first-class', 'X-Men: First Class', 'fox-xmen', '2011-06-03', 132, 'Matthew Vaughn', { year: 1962, wiki: 'X-Men:_First_Class', summary: 'In 1962, young Charles Xavier and Erik Lehnsherr form the first X-Men and then split during the Cuban Missile Crisis.' }),
  M('mov-the-wolverine', 'The Wolverine', 'fox-xmen', '2013-07-26', 126, 'James Mangold', { year: 2013, wiki: 'The_Wolverine_(film)', summary: 'Logan travels to Japan and temporarily loses his healing factor.' }),
  M('mov-days-of-future-past', 'X-Men: Days of Future Past', 'fox-xmen', '2014-05-23', 132, 'Bryan Singer', { year: 1973, wiki: 'X-Men:_Days_of_Future_Past', featured: 1, summary: 'Wolverine\'s mind is sent back to 1973 to stop the Sentinel program, rewriting the X-Men timeline.' }),
  M('mov-deadpool', 'Deadpool', 'fox-xmen', '2016-02-12', 108, 'Tim Miller', { year: 2016, wiki: 'Deadpool_(film)', summary: 'Wade Wilson becomes the disfigured, unkillable Deadpool and hunts the man responsible.' }),
  M('mov-apocalypse', 'X-Men: Apocalypse', 'fox-xmen', '2016-05-27', 144, 'Bryan Singer', { year: 1983, wiki: 'X-Men:_Apocalypse', summary: 'In 1983, the ancient mutant Apocalypse awakens and recruits followers.' }),
  M('mov-logan', 'Logan', 'fox-xmen', '2017-03-03', 137, 'James Mangold', { year: 2029, wiki: 'Logan_(film)', featured: 1, summary: 'In 2029, an aging Logan protects a young mutant, Laura, while caring for a failing Charles Xavier.', doom: "Deadpool & Wolverine treats Logan's death as the loss of Earth-10005's \"anchor being\"." }),
  M('mov-deadpool-2', 'Deadpool 2', 'fox-xmen', '2018-05-18', 119, 'David Leitch', { year: 2018, wiki: 'Deadpool_2', summary: 'Deadpool protects a young mutant from the time-travelling soldier Cable and forms X-Force.' }),
  M('mov-dark-phoenix', 'Dark Phoenix', 'fox-xmen', '2019-06-07', 113, 'Simon Kinberg', { year: 1992, wiki: 'Dark_Phoenix_(film)', summary: 'Jean Grey absorbs a cosmic force during a space rescue and loses control.' }),
  M('mov-new-mutants', 'The New Mutants', 'fox-xmen', '2020-08-28', 94, 'Josh Boone', { year: 2020, wiki: 'The_New_Mutants_(film)', summary: 'Young mutants are held in a secret facility.' }),

  // ---------------- Fox Fantastic Four ----------------
  M('mov-ff-2005', 'Fantastic Four (2005)', 'fox-ff', '2005-07-08', 106, 'Tim Story', { wiki: 'Fantastic_Four_(2005_film)', summary: 'A cosmic storm gives four astronauts powers, and Victor Von Doom becomes their enemy.' }),
  M('mov-ff-silver-surfer', 'Fantastic Four: Rise of the Silver Surfer', 'fox-ff', '2007-06-15', 92, 'Tim Story', { wiki: 'Fantastic_Four:_Rise_of_the_Silver_Surfer', summary: 'The Silver Surfer heralds the arrival of a planet-consuming force.' }),
  M('mov-ff-2015', 'Fantastic Four (2015)', 'fox-ff', '2015-08-07', 100, 'Josh Trank', { wiki: 'Fantastic_Four_(2015_film)', summary: 'A reboot in which young scientists gain powers after a trip to another dimension.' }),

  // ---------------- Sony live action / animation ----------------
  M('mov-spider-man-2002', 'Spider-Man (2002)', 'raimi', '2002-05-03', 121, 'Sam Raimi', { wiki: 'Spider-Man_(2002_film)', summary: 'Peter Parker gains spider powers and faces the Green Goblin.' }),
  M('mov-spider-man-2', 'Spider-Man 2', 'raimi', '2004-06-30', 127, 'Sam Raimi', { wiki: 'Spider-Man_2', summary: 'Peter struggles with his double life and battles Doctor Octopus.' }),
  M('mov-spider-man-3', 'Spider-Man 3', 'raimi', '2007-05-04', 139, 'Sam Raimi', { wiki: 'Spider-Man_3', summary: 'An alien symbiote, Sandman and a new Goblin push Peter to his limit.' }),
  M('mov-amazing-spider-man', 'The Amazing Spider-Man', 'webb', '2012-07-03', 136, 'Marc Webb', { wiki: 'The_Amazing_Spider-Man_(film)', summary: 'A rebooted Peter Parker investigates his parents\' past and fights the Lizard.' }),
  M('mov-amazing-spider-man-2', 'The Amazing Spider-Man 2', 'webb', '2014-05-02', 142, 'Marc Webb', { wiki: 'The_Amazing_Spider-Man_2', summary: 'Peter faces Electro and Harry Osborn, with tragic results for Gwen Stacy.' }),
  M('mov-venom', 'Venom', 'ssu', '2018-10-05', 112, 'Ruben Fleischer', { wiki: 'Venom_(2018_film)', summary: 'Journalist Eddie Brock bonds with the alien symbiote Venom.' }),
  M('mov-venom-carnage', 'Venom: Let There Be Carnage', 'ssu', '2021-10-01', 97, 'Andy Serkis', { wiki: 'Venom:_Let_There_Be_Carnage', summary: 'Eddie and Venom face Carnage; a credits scene pulls them into the MCU.' }),
  M('mov-venom-last-dance', 'Venom: The Last Dance', 'ssu', '2024-10-25', 109, 'Kelly Marcel', { wiki: 'Venom:_The_Last_Dance', summary: "Eddie and Venom are hunted by forces serving the symbiotes' creator, Knull." }),
  M('mov-into-spider-verse', 'Spider-Man: Into the Spider-Verse', 'spider-verse', '2018-12-14', 117, 'Bob Persichetti, Peter Ramsey and Rodney Rothman', { kind: 'animated-movie', wiki: 'Spider-Man:_Into_the_Spider-Verse', summary: 'Teenager Miles Morales becomes Spider-Man and meets Spider-People from other universes.' }),
  M('mov-across-spider-verse', 'Spider-Man: Across the Spider-Verse', 'spider-verse', '2023-06-02', 140, 'Joaquim Dos Santos, Kemp Powers and Justin K. Thompson', { kind: 'animated-movie', wiki: 'Spider-Man:_Across_the_Spider-Verse', summary: 'Miles clashes with the Spider-Society over "canon events".' }),

  // ---------------- Legacy ----------------
  M('mov-blade', 'Blade', 'blade-trilogy', '1998-08-21', 120, 'Stephen Norrington', { wiki: 'Blade_(1998_film)', summary: 'The half-vampire hunter Blade battles the vampire Deacon Frost.' }),
];

const S = (id, name, cont, release, x = {}) => ({ id, name, cont, kind: 'series', release, status: 'released', ...x });

export const series = [
  S('ser-wandavision', 'WandaVision', 'mcu', '2021-01-15', {
    end: '2021-03-05', platform: 'Disney+', phase: 'Phase Four', saga: 'Multiverse Saga', year: 2023, chrono: 26, wiki: 'WandaVision', featured: 1,
    summary: 'Grieving Vision, Wanda Maximoff traps the town of Westview inside a sitcom reality and learns she is the Scarlet Witch.',
    seasons: [{ n: 1, release: '2021-01-15', summary: 'Nine episodes.', episodes: [
      ['Filmed Before a Live Studio Audience', '2021-01-15', 'Wanda and Vision live as newlyweds in a black-and-white 1950s-style sitcom, with hints that something is wrong.'],
      ["Don't Touch That Dial", '2021-01-15', 'A talent show and strange interruptions; Wanda becomes pregnant.'],
      ['Now in Color', '2021-01-22', 'The show shifts to the 1970s; Wanda gives birth to twins, Tommy and Billy.'],
      ['We Interrupt This Program', '2021-01-29', 'Outside view: Monica Rambeau, S.W.O.R.D., Jimmy Woo and Darcy Lewis investigate the anomaly around Westview.'],
      ['On a Very Special Episode...', '2021-02-05', 'The twins age up; a "Pietro" arrives played by a different actor.'],
      ['All-New Halloween Spooktacular!', '2021-02-12', 'Vision tests the edge of the Hex and starts to come apart.'],
      ['Breaking the Fourth Wall', '2021-02-19', 'Agnes reveals herself as the witch Agatha Harkness.'],
      ['Previously On', '2021-02-26', "Agatha forces Wanda through her memories of grief; Agatha names her the Scarlet Witch. S.W.O.R.D. reactivates Vision's original body as White Vision."],
      ['The Series Finale', '2021-03-05', 'Wanda defeats Agatha, releases Westview, and leaves with the Darkhold; Hex-Vision and the twins vanish.'],
    ] }],
  }),
  S('ser-falcon-winter-soldier', 'The Falcon and the Winter Soldier', 'mcu', '2021-03-19', {
    end: '2021-04-23', platform: 'Disney+', phase: 'Phase Four', saga: 'Multiverse Saga', year: 2024, chrono: 28, wiki: 'The_Falcon_and_the_Winter_Soldier',
    summary: 'Sam Wilson and Bucky Barnes face the Flag Smashers and the government\'s replacement Captain America, John Walker; Sam takes up the shield.',
  }),
  S('ser-loki', 'Loki', 'mcu', '2021-06-09', {
    end: '2023-11-09', platform: 'Disney+', phase: 'Phase Four / Five', saga: 'Multiverse Saga', chrono: 24, wiki: 'Loki_(TV_series)', featured: 1,
    summary: 'The 2012 Loki variant who escaped in Endgame is arrested by the Time Variance Authority, and his choices break the Sacred Timeline into a multiverse.',
    doom: 'Explains the TVA, variants, branching timelines and He Who Remains. Tom Hiddleston is in the announced Doomsday cast.',
    seasons: [
      { n: 1, release: '2021-06-09', summary: 'Loki meets the TVA and the variant Sylvie.', episodes: [
        ['Glorious Purpose', '2021-06-09', 'Loki is captured by the TVA after escaping with the Tesseract and meets agent Mobius.'],
        ['The Variant', '2021-06-16', 'Loki helps hunt a dangerous Loki variant who is killing Minutemen.'],
        ['Lamentis', '2021-06-23', 'Loki and the variant, Sylvie, are stranded on a doomed moon.'],
        ['The Nexus Event', '2021-06-30', 'The TVA\'s workers are revealed to be variants themselves; Loki is "pruned".'],
        ['Journey into Mystery', '2021-07-07', 'Loki wakes in the Void with other Loki variants and the creature Alioth.'],
        ['For All Time. Always.', '2021-07-14', 'At the Citadel at the End of Time, He Who Remains explains the TVA. Sylvie kills him and the timeline branches.'],
      ] },
      { n: 2, release: '2023-10-05', summary: 'The TVA struggles as branches multiply.', episodes: [
        ['Ouroboros', '2023-10-05', 'Loki is slipping through time; Mobius and Ouroboros ("O.B.") try to stabilize him.'],
        ['Breaking Brad', '2023-10-12', 'The team tracks Sylvie and a rogue agent while the Temporal Loom strains.'],
        ['1893', '2023-10-19', 'At the 1893 Chicago World\'s Fair they meet Victor Timely, a He Who Remains variant.'],
        ['Heart of the TVA', '2023-10-26', 'An attempt to fix the Loom with Timely fails catastrophically.'],
        ['Science/Fiction', '2023-11-02', 'Loki gains control over his time-slipping.'],
        ['Glorious Purpose', '2023-11-09', 'Loki destroys the failing Loom and takes the throne at the End of Time, holding the branching timelines together.'],
      ] },
    ],
  }),
  S('ser-what-if', 'What If...?', 'mcu-multiverse', '2021-08-11', {
    end: '2024-12-29', kind: 'animated-series', platform: 'Disney+', saga: 'Multiverse Saga', wiki: 'What_If...%3F_(TV_series)',
    summary: 'The Watcher observes alternate MCU realities, such as Captain Carter and Strange Supreme.',
  }),
  S('ser-hawkeye', 'Hawkeye', 'mcu', '2021-11-24', { end: '2021-12-22', platform: 'Disney+', phase: 'Phase Four', chrono: 32, wiki: 'Hawkeye_(2021_TV_series)', summary: 'Clint Barton trains Kate Bishop over Christmas while dealing with his Ronin past. Yelena Belova hunts Clint.' }),
  S('ser-moon-knight', 'Moon Knight', 'mcu', '2022-03-30', { end: '2022-05-04', platform: 'Disney+', phase: 'Phase Four', wiki: 'Moon_Knight_(TV_series)', summary: 'Marc Spector and Steven Grant share one body and serve the Egyptian god Khonshu.' }),
  S('ser-ms-marvel', 'Ms. Marvel', 'mcu', '2022-06-08', { end: '2022-07-13', platform: 'Disney+', phase: 'Phase Four', wiki: 'Ms._Marvel_(TV_series)', summary: 'Kamala Khan gains powers from a family bangle; the finale suggests she is a mutant.' }),
  S('ser-she-hulk', 'She-Hulk: Attorney at Law', 'mcu', '2022-08-18', { end: '2022-10-13', platform: 'Disney+', phase: 'Phase Four', wiki: 'She-Hulk:_Attorney_at_Law', summary: 'Jennifer Walters gains Hulk powers from her cousin Bruce\'s blood and works as a superhuman-law attorney.' }),
  S('ser-secret-invasion', 'Secret Invasion', 'mcu', '2023-06-21', { end: '2023-07-26', platform: 'Disney+', phase: 'Phase Five', wiki: 'Secret_Invasion_(TV_series)', summary: 'Nick Fury returns to Earth to stop a faction of Skrulls hidden in positions of power.' }),
  S('ser-echo', 'Echo', 'mcu', '2024-01-09', { end: '2024-01-09', platform: 'Disney+', phase: 'Phase Five', wiki: 'Echo_(miniseries)', summary: 'Maya Lopez confronts Wilson Fisk and reconnects with her Choctaw family.' }),
  S('ser-agatha', 'Agatha All Along', 'mcu', '2024-09-18', { end: '2024-10-30', platform: 'Disney+', phase: 'Phase Five', wiki: 'Agatha_All_Along', summary: 'Agatha Harkness walks the Witches\' Road with a coven and a mysterious teen.' }),
  S('ser-daredevil-born-again', 'Daredevil: Born Again', 'mcu', '2025-03-04', { platform: 'Disney+', phase: 'Phase Five', wiki: 'Daredevil:_Born_Again', summary: 'Matt Murdock and Wilson Fisk, now Mayor of New York, return in an MCU series.' }),
  S('ser-ironheart', 'Ironheart', 'mcu', '2025-06-24', { end: '2025-07-01', platform: 'Disney+', phase: 'Phase Five', wiki: 'Ironheart_(miniseries)', summary: 'Riri Williams builds armor and becomes involved with the magic-wielding Parker Robbins (the Hood).' }),
  S('ser-agents-of-shield', 'Agents of S.H.I.E.L.D.', 'mcu', '2013-09-24', { end: '2020-08-12', platform: 'ABC', wiki: 'Agents_of_S.H.I.E.L.D.', summary: 'Phil Coulson leads a S.H.I.E.L.D. team. Ties into early MCU films; later seasons diverge and their canon status in the films is not established on screen.', verify: 'needs-review' }),
  S('ser-daredevil-netflix', 'Daredevil (Netflix)', 'netflix', '2015-04-10', { end: '2018-10-19', platform: 'Netflix', wiki: 'Daredevil_(TV_series)', summary: 'Blind lawyer Matt Murdock fights crime in Hell\'s Kitchen as Daredevil against Wilson Fisk.' }),
  S('ser-defenders', 'The Defenders', 'netflix', '2017-08-18', { end: '2017-08-18', platform: 'Netflix', wiki: 'The_Defenders_(miniseries)', summary: 'Daredevil, Jessica Jones, Luke Cage and Iron Fist unite against the Hand.' }),
  S('ser-x-men-97', "X-Men '97", 'xmen-animated', '2024-03-20', { kind: 'animated-series', platform: 'Disney+', wiki: "X-Men_'97", summary: 'Revival of X-Men: The Animated Series; the X-Men carry on after Professor X leaves Earth.' }),
];
