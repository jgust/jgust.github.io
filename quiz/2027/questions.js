/**
 * NYE 2027 Music Quiz — 7-Part Configuration & Sample Questions
 *
 * Planned full quiz:
 *   Part 1: '80s '90s '00s '10s & '20s  (10 songs — 1 pt Artist, 1 pt Song)
 *   Part 2: Guess the Decade           (8 songs — 1 pt Decade, 3 pts Exact Year)
 *   Part 3: Guess the Connection       (3 sets × 3 songs — 5 pts Connection)
 *   Part 4: Guess the Language         (6 foreign covers — 1 pt Language, +2 pts Song & Artist)
 *   Part 5: Guess the Song (Lyrics)    (3 Google-translated Icelandic lyrics — 3 pts)
 *   Part 6: Guess the Song Title       (8 consonants-only titles, 15s timer — 1 pt)
 *   Part 7: Fill in the Blank          (6 lyric/trivia blanks — 1 pt)
 *
 * Currently seeded with 1 sample per part so you can test every format before
 * we add your real songs & questions!
 */

window.QUIZ_CONFIG = {
  title: "New Year's Eve 2027 Music Quiz",
  subtitle: "Family Edition • 7 Parts • Ringing in 2027",
  roomCode: "NYE27",
  tvPin: "2407",
  hostPin: "7534",
  defaultTeams: [
    { id: "sparklers", name: "The Sparklers", emoji: "✨", color: "#f5d07a" },
    { id: "midnight", name: "Midnight Groove", emoji: "🥂", color: "#38bdf8" }
  ]
};

window.QUIZ_PARTS = [
  {
    part: 1,
    title: "Part 1 • '80s, '90s, '00s, '10s & '20s",
    rules: "10 songs (2 per decade, shuffled). Guess the Artist (1 pt) and Song Title (1 pt)."
  },
  {
    part: 2,
    title: "Part 2 • Guess the Decade",
    rules: "8 songs from 1950–2026. 1 pt for the right decade (y0–y9), or 3 pts for the exact year!"
  },
  {
    part: 3,
    title: "Part 3 • Guess the Connection",
    rules: "3 sets of 3 songs. Find the hidden connection linking each trio for 5 pts!"
  },
  {
    part: 4,
    title: "Part 4 • Guess the Language",
    rules: "6 foreign-language songs & covers. 1 pt for the language + 2 extra pts for the song & original artist."
  },
  {
    part: 5,
    title: "Part 5 • Lost in Translation",
    rules: "2 famous songs translated into Icelandic. 3 pts for guessing each song!"
  },
  {
    part: 6,
    title: "Part 6 • Consonants Only",
    rules: "8 song titles with vowels removed. Each title appears for 15 seconds then vanishes! 1 pt each."
  },
  {
    part: 7,
    title: "Part 7 • Fill in the Blank",
    rules: "6 music questions where you fill in the missing word or phrase. 1 pt each."
  }
];

window.QUIZ_QUESTIONS = [
  // ---------- PART 1: '80s '90s '00s '10s & '20s (10 songs, shuffled) ----------
  // Audio filenames p1_01.mp3 .. p1_10.mp3 match your 1–10 list!
  {
    id: "p1_q1",
    part: 1,
    round: "Part 1 • '80s–'20s",
    format: "audio",
    scoreOptions: [0, 1, 2],
    prompt: "Name the Artist and Song Title.",
    bonusPrompt: "1 pt for Artist • 1 pt for Song Title",
    placeholder: "Type Artist and Song Title...",
    audioFile: "p1_05.mp3",
    demoTrack: "disco",
    answerDisplay: "Coldplay – Viva La Vida",
    bonusAnswer: "Decade: '00s (2008)",
    funFact: "The title comes from a painting by Mexican artist Frida Kahlo—she painted 'Viva la Vida' ('Long Live Life') on a watermelon shortly before she died."
  },
  {
    id: "p1_q2",
    part: 1,
    round: "Part 1 • '80s–'20s",
    format: "audio",
    scoreOptions: [0, 1, 2],
    prompt: "Name the Artist and Song Title.",
    bonusPrompt: "1 pt for Artist • 1 pt for Song Title",
    placeholder: "Type Artist and Song Title...",
    audioFile: "p1_02.mp3",
    demoTrack: "synthwave",
    answerDisplay: "Soft Cell – Tainted Love",
    bonusAnswer: "Decade: '80s (1981)",
    funFact: "Surprise cover: it was originally a Northern Soul track recorded by Gloria Jones back in 1964!"
  },
  {
    id: "p1_q3",
    part: 1,
    round: "Part 1 • '80s–'20s",
    format: "audio",
    scoreOptions: [0, 1, 2],
    prompt: "Name the Artist and Song Title.",
    bonusPrompt: "1 pt for Artist • 1 pt for Song Title",
    placeholder: "Type Artist and Song Title...",
    audioFile: "p1_09.mp3",
    demoTrack: "retro",
    answerDisplay: "The Weeknd – Blinding Lights",
    bonusAnswer: "Decade: '20s (2019/2020)",
    funFact: "Spent 90 weeks on the Billboard Hot 100 and became the first song in history to pass 4 billion streams on Spotify."
  },
  {
    id: "p1_q4",
    part: 1,
    round: "Part 1 • '80s–'20s",
    format: "audio",
    scoreOptions: [0, 1, 2],
    prompt: "Name the Artist and Song Title.",
    bonusPrompt: "1 pt for Artist • 1 pt for Song Title",
    placeholder: "Type Artist and Song Title...",
    audioFile: "p1_04.mp3",
    demoTrack: "rock",
    answerDisplay: "4 Non Blondes – What's Up?",
    bonusAnswer: "Decade: '90s (1993)",
    funFact: "The words 'What's up?' never appear in the lyrics—Linda Perry titled it that to avoid confusion with Marvin Gaye's 'What's Going On'."
  },
  {
    id: "p1_q5",
    part: 1,
    round: "Part 1 • '80s–'20s",
    format: "audio",
    scoreOptions: [0, 1, 2],
    prompt: "Name the Artist and Song Title.",
    bonusPrompt: "1 pt for Artist • 1 pt for Song Title",
    placeholder: "Type Artist and Song Title...",
    audioFile: "p1_08.mp3",
    demoTrack: "disco",
    answerDisplay: "Avicii – Levels",
    bonusAnswer: "Decade: '10s (2011)",
    funFact: "The famous vocal sample ('Oh, sometimes I get a good feeling') is from Etta James's 1962 song 'Something's Got a Hold on Me'."
  },
  {
    id: "p1_q6",
    part: 1,
    round: "Part 1 • '80s–'20s",
    format: "audio",
    scoreOptions: [0, 1, 2],
    prompt: "Name the Artist and Song Title.",
    bonusPrompt: "1 pt for Artist • 1 pt for Song Title",
    placeholder: "Type Artist and Song Title...",
    audioFile: "p1_01.mp3",
    demoTrack: "synthwave",
    answerDisplay: "Rick Astley – Never Gonna Give You Up",
    bonusAnswer: "Decade: '80s (1987)",
    funFact: "Rick Astley was just 21 when it hit #1 in 25 countries—and 20 years later, 'Rickrolling' gave it a whole second life on the internet."
  },
  {
    id: "p1_q7",
    part: 1,
    round: "Part 1 • '80s–'20s",
    format: "audio",
    scoreOptions: [0, 1, 2],
    prompt: "Name the Artist and Song Title.",
    bonusPrompt: "1 pt for Artist • 1 pt for Song Title",
    placeholder: "Type Artist and Song Title...",
    audioFile: "p1_10.mp3",
    demoTrack: "retro",
    answerDisplay: "Billie Eilish – Birds of a Feather",
    bonusAnswer: "Decade: '20s (2024)",
    funFact: "Written with her brother Finneas, it became the most-streamed song on Spotify in 2024—even though it wasn't originally planned as a single."
  },
  {
    id: "p1_q8",
    part: 1,
    round: "Part 1 • '80s–'20s",
    format: "audio",
    scoreOptions: [0, 1, 2],
    prompt: "Name the Artist and Song Title.",
    bonusPrompt: "1 pt for Artist • 1 pt for Song Title",
    placeholder: "Type Artist and Song Title...",
    audioFile: "p1_06.mp3",
    demoTrack: "disco",
    answerDisplay: "Beyoncé – Single Ladies (Put a Ring on It)",
    bonusAnswer: "Decade: '00s (2008)",
    funFact: "The iconic black-and-white music video was shot in a single continuous take—after Beyoncé and her dancers ran it more than 50 times."
  },
  {
    id: "p1_q9",
    part: 1,
    round: "Part 1 • '80s–'20s",
    format: "audio",
    scoreOptions: [0, 1, 2],
    prompt: "Name the Artist and Song Title.",
    bonusPrompt: "1 pt for Artist • 1 pt for Song Title",
    placeholder: "Type Artist and Song Title...",
    audioFile: "p1_03.mp3",
    demoTrack: "rock",
    answerDisplay: "The Rembrandts – I'll Be There For You",
    bonusAnswer: "Decade: '90s (1995)",
    funFact: "It started as a 45-second TV theme for Friends—the band only recorded a full 3-minute song after radio DJs began looping the TV clip on air!"
  },
  {
    id: "p1_q10",
    part: 1,
    round: "Part 1 • '80s–'20s",
    format: "audio",
    scoreOptions: [0, 1, 2],
    prompt: "Name the Artist and Song Title.",
    bonusPrompt: "1 pt for Artist • 1 pt for Song Title",
    placeholder: "Type Artist and Song Title...",
    audioFile: "p1_07.mp3",
    demoTrack: "synthwave",
    answerDisplay: "Bruno Mars – Just the Way You Are",
    bonusAnswer: "Decade: '10s (2010)",
    funFact: "Both CeeLo Green and Lupe Fiasco passed on this song before Bruno Mars decided to keep it as his debut solo single."
  },

  // ---------- PART 2: Guess the Decade (8 songs, 1950–2026) ----------
  // Audio filenames: p2_01.m4a .. p2_08.m4a
  {
    id: "p2_q1",
    part: 2,
    round: "Part 2 • Guess the Decade",
    format: "audio",
    scoreOptions: [0, 1, 3],
    prompt: "Which decade is this song from? (1950–2026)",
    bonusPrompt: "1 pt for correct decade (y0–y9) • 3 pts for the exact year!",
    placeholder: "Type decade (e.g. 80s) or exact year...",
    audioFile: "p2_01.m4a",
    demoTrack: "synthwave",
    answerDisplay: "'80s — Exact year: 1984",
    bonusAnswer: "Alphaville – Big in Japan",
    funFact: "Written after singer Marian Gold saw a poster in West Berlin for a British punk band called Big in Japan—the title went on to become a famous music industry phrase."
  },
  {
    id: "p2_q2",
    part: 2,
    round: "Part 2 • Guess the Decade",
    format: "audio",
    scoreOptions: [0, 1, 3],
    prompt: "Which decade is this song from? (1950–2026)",
    bonusPrompt: "1 pt for correct decade (y0–y9) • 3 pts for the exact year!",
    placeholder: "Type decade (e.g. 60s) or exact year...",
    audioFile: "p2_02.m4a",
    demoTrack: "retro",
    answerDisplay: "'60s — Exact year: 1960",
    bonusAnswer: "Elvis Presley – Such a Night",
    funFact: "Recorded in April 1960 right after Elvis returned from his US Army service in Germany, for his comeback album 'Elvis Is Back!'."
  },
  {
    id: "p2_q3",
    part: 2,
    round: "Part 2 • Guess the Decade",
    format: "audio",
    scoreOptions: [0, 1, 3],
    prompt: "Which decade is this song from? (1950–2026)",
    bonusPrompt: "1 pt for correct decade (y0–y9) • 3 pts for the exact year!",
    placeholder: "Type decade (e.g. 60s) or exact year...",
    audioFile: "p2_03.m4a",
    demoTrack: "rock",
    answerDisplay: "'60s — Exact year: 1969",
    bonusAnswer: "The Beatles – Come Together",
    funFact: "John Lennon originally wrote it as a campaign song for psychologist Timothy Leary's run for Governor of California, borrowing his slogan 'Come together, join the party'."
  },
  {
    id: "p2_q4",
    part: 2,
    round: "Part 2 • Guess the Decade",
    format: "audio",
    scoreOptions: [0, 1, 3],
    prompt: "Which decade is this song from? (1950–2026)",
    bonusPrompt: "1 pt for correct decade (y0–y9) • 3 pts for the exact year!",
    placeholder: "Type decade (e.g. 00s) or exact year...",
    audioFile: "p2_04.m4a",
    demoTrack: "disco",
    answerDisplay: "'00s — Exact year: 2000",
    bonusAnswer: "Coldplay – Yellow",
    funFact: "Chris Martin came up with the title while staring at the night sky in Wales—and glancing at a copy of the Yellow Pages phone book nearby!"
  },
  {
    id: "p2_q5",
    part: 2,
    round: "Part 2 • Guess the Decade",
    format: "audio",
    scoreOptions: [0, 1, 3],
    prompt: "Which decade is this song from? (1950–2026)",
    bonusPrompt: "1 pt for correct decade (y0–y9) • 3 pts for the exact year!",
    placeholder: "Type decade (e.g. 10s) or exact year...",
    audioFile: "p2_05.m4a",
    demoTrack: "disco",
    answerDisplay: "'10s — Exact year: 2014",
    bonusAnswer: "Taylor Swift – Shake It Off",
    funFact: "Marked Taylor Swift's official leap from country into pure pop—it debuted at #1 on the Billboard Hot 100 and stayed on the chart for 50 weeks."
  },
  {
    id: "p2_q6",
    part: 2,
    round: "Part 2 • Guess the Decade",
    format: "audio",
    scoreOptions: [0, 1, 3],
    prompt: "Which decade is this song from? (1950–2026)",
    bonusPrompt: "1 pt for correct decade (y0–y9) • 3 pts for the exact year!",
    placeholder: "Type decade (e.g. 50s) or exact year...",
    audioFile: "p2_06.m4a",
    demoTrack: "rock",
    answerDisplay: "'50s — Exact year: 1957",
    bonusAnswer: "Jerry Lee Lewis – Great Balls of Fire",
    funFact: "Recorded in a single legendary session at Sun Studio in Memphis—Jerry Lee Lewis was famous for hammering the piano keys with his fists, elbows, and even his feet."
  },
  {
    id: "p2_q7",
    part: 2,
    round: "Part 2 • Guess the Decade",
    format: "audio",
    scoreOptions: [0, 1, 3],
    prompt: "Which decade is this song from? (1950–2026)",
    bonusPrompt: "1 pt for correct decade (y0–y9) • 3 pts for the exact year!",
    placeholder: "Type decade (e.g. 00s) or exact year...",
    audioFile: "p2_07.m4a",
    demoTrack: "rock",
    answerDisplay: "'00s — Exact year: 2008",
    bonusAnswer: "Kings of Leon – Sex on Fire",
    funFact: "The band almost left it off the album because singer Caleb Followill thought the title was too cheesy—it ended up winning them a Grammy!"
  },
  {
    id: "p2_q8",
    part: 2,
    round: "Part 2 • Guess the Decade",
    format: "audio",
    scoreOptions: [0, 1, 3],
    prompt: "Which decade is this song from? (1950–2026)",
    bonusPrompt: "1 pt for correct decade (y0–y9) • 3 pts for the exact year!",
    placeholder: "Type decade (e.g. 90s) or exact year...",
    audioFile: "p2_08.m4a",
    demoTrack: "synthwave",
    answerDisplay: "'90s — Exact year: 1998 (recorded 1992)",
    bonusAnswer: "2Pac – Changes",
    funFact: "Samples Bruce Hornsby's 1986 hit 'The Way It Is'—recorded in 1992 and released posthumously in 1998, becoming the first posthumous track nominated for Best Rap Solo Performance at the Grammys."
  },

  // ---------- PART 3: Guess the Connection (3 sets × 3 songs) ----------
  // Audio filenames: p3_01_a/b/c.m4a, p3_02_a/b/c.m4a, p3_03_a/b/c.m4a
  {
    id: "p3_q1",
    part: 3,
    round: "Part 3 • Guess the Connection (Set 1 of 3)",
    format: "connection",
    scoreOptions: [0, 5],
    prompt: "Listen to all 3 songs — what is the hidden connection between them?",
    bonusPrompt: "5 points if you crack the connection!",
    placeholder: "Type the connection between the 3 songs...",
    audioClips: [
      { label: "Song 1", file: "p3_01_a.m4a", demoTrack: "retro" },
      { label: "Song 2", file: "p3_01_b.m4a", demoTrack: "disco" },
      { label: "Song 3", file: "p3_01_c.m4a", demoTrack: "rock" }
    ],
    answerDisplay: "Connection: Died in a plane crash (or tragic accident)",
    bonusAnswer: "1. Buddy Holly – Everyday • 2. Otis Redding – (Sittin' On) The Dock of the Bay • 3. Lynyrd Skynyrd – Sweet Home Alabama",
    funFact: "Buddy Holly died in the 1959 crash known as 'The Day the Music Died', Otis Redding died in a 1967 crash just 3 days after recording 'Dock of the Bay', and Lynyrd Skynyrd's plane crashed in 1977."
  },
  {
    id: "p3_q2",
    part: 3,
    round: "Part 3 • Guess the Connection (Set 2 of 3)",
    format: "connection",
    scoreOptions: [0, 5],
    prompt: "Listen to all 3 songs — what is the hidden connection between them?",
    bonusPrompt: "5 points if you crack the connection!",
    placeholder: "Type the connection between the 3 songs...",
    audioClips: [
      { label: "Song 1", file: "p3_02_a.m4a", demoTrack: "disco" },
      { label: "Song 2", file: "p3_02_b.m4a", demoTrack: "synthwave" },
      { label: "Song 3", file: "p3_02_c.m4a", demoTrack: "disco" }
    ],
    answerDisplay: "Connection: All starred on Disney's 'Mickey Mouse Club' as kids — OR all written/produced by Max Martin!",
    bonusAnswer: "1. Britney Spears – ...Baby One More Time • 2. Christina Aguilera – Your Body • 3. Justin Timberlake – Can't Stop the Feeling!",
    funFact: "Britney, Christina, and Justin all performed together as kids on 'The All-New Mickey Mouse Club' (1993–94)—and Swedish hitmaker Max Martin co-wrote and produced all three of these songs!"
  },
  {
    id: "p3_q3",
    part: 3,
    round: "Part 3 • Guess the Connection (Set 3 of 3)",
    format: "connection",
    scoreOptions: [0, 5],
    prompt: "Listen to all 3 songs — what is the hidden connection between them?",
    bonusPrompt: "5 points if you crack the connection!",
    placeholder: "Type the connection between the 3 songs...",
    audioClips: [
      { label: "Song 1", file: "p3_03_a.m4a", demoTrack: "retro" },
      { label: "Song 2", file: "p3_03_b.m4a", demoTrack: "rock" },
      { label: "Song 3", file: "p3_03_c.m4a", demoTrack: "rock" }
    ],
    answerDisplay: "Connection: All belong to the '27 Club' (died at age 27) — or struggled with severe addiction",
    bonusAnswer: "1. Amy Winehouse – Back to Black • 2. Nirvana (Kurt Cobain) – Smells Like Teen Spirit • 3. Janis Joplin – Piece of My Heart",
    funFact: "Amy Winehouse, Kurt Cobain, and Janis Joplin are all iconic members of the '27 Club', alongside Jimi Hendrix, Jim Morrison, and Brian Jones."
  },

  // ---------- PART 4: Guess the Language (6 songs) ----------
  // Audio filenames: p4_01.m4a .. p4_06.m4a
  {
    id: "p4_q1",
    part: 4,
    round: "Part 4 • Guess the Language",
    format: "audio",
    scoreOptions: [0, 1, 2, 3],
    prompt: "Which language is being sung — and what is the song & original artist?",
    bonusPrompt: "1 pt Language • +2 pts Song & Original Artist",
    placeholder: "Type Language + Song & Artist...",
    audioFile: "p4_01.m4a",
    demoTrack: "retro",
    answerDisplay: "Language: Japanese",
    bonusAnswer: "Kyu Sakamoto – Sukiyaki (Ue o Muite Arukō)",
    funFact: "Originally titled 'I Look Up As I Walk', Western execs renamed it 'Sukiyaki' after a Japanese hot-pot dish just because it was easier to pronounce—it hit #1 in the US in 1963!"
  },
  {
    id: "p4_q2",
    part: 4,
    round: "Part 4 • Guess the Language",
    format: "audio",
    scoreOptions: [0, 1, 2, 3],
    prompt: "Which language is being sung — and what is the song & original artist?",
    bonusPrompt: "1 pt Language • +2 pts Song & Original Artist",
    placeholder: "Type Language + Song & Artist...",
    audioFile: "p4_02.m4a",
    demoTrack: "disco",
    answerDisplay: "Language: Portuguese",
    bonusAnswer: "Michel Teló – Ai Se Eu Te Pego",
    funFact: "Became a massive global hit after footballers Cristiano Ronaldo and Neymar celebrated goals on the pitch using the song's signature dance!"
  },
  {
    id: "p4_q3",
    part: 4,
    round: "Part 4 • Guess the Language",
    format: "audio",
    scoreOptions: [0, 1, 2, 3],
    prompt: "Which language is being sung — and what is the song & original artist?",
    bonusPrompt: "1 pt Language • +2 pts Song & Original Artist",
    placeholder: "Type Language + Song & Artist...",
    audioFile: "p4_03.m4a",
    demoTrack: "disco",
    answerDisplay: "Language: Spanish",
    bonusAnswer: "Original: ABBA – Dancing Queen",
    funFact: "ABBA recorded an entire Spanish album ('Gracias Por La Música', 1980)—including 'Reina Danzante'—even though none of the four members spoke fluent Spanish!"
  },
  {
    id: "p4_q4",
    part: 4,
    round: "Part 4 • Guess the Language",
    format: "audio",
    scoreOptions: [0, 1, 2, 3],
    prompt: "Which language is being sung — and what is the song & original artist?",
    bonusPrompt: "1 pt Language • +2 pts Song & Original Artist",
    placeholder: "Type Language + Song & Artist...",
    audioFile: "p4_04.m4a",
    demoTrack: "synthwave",
    answerDisplay: "Language: Mandarin / Taiwanese",
    bonusAnswer: "Original: Michael Jackson – Billie Jean",
    funFact: "Producer Quincy Jones originally wanted to trim the iconic 29-second bass intro, but Michael Jackson insisted on keeping it because 'it makes me want to dance'."
  },
  {
    id: "p4_q5",
    part: 4,
    round: "Part 4 • Guess the Language",
    format: "audio",
    scoreOptions: [0, 1, 2, 3],
    prompt: "Which language is being sung — and what is the song & original artist?",
    bonusPrompt: "1 pt Language • +2 pts Song & Original Artist",
    placeholder: "Type Language + Song & Artist...",
    audioFile: "p4_05.m4a",
    demoTrack: "retro",
    answerDisplay: "Language: Finnish",
    bonusAnswer: "Original: The Righteous Brothers – You've Lost That Lovin' Feelin'",
    funFact: "According to BMI, 'You've Lost That Lovin' Feelin'' (1964) was the most-played song on US radio and TV in the entire 20th century—over 8 million broadcasts!"
  },
  {
    id: "p4_q6",
    part: 4,
    round: "Part 4 • Guess the Language",
    format: "audio",
    scoreOptions: [0, 1, 2, 3],
    prompt: "Which language is being sung — and what is the song & original artist?",
    bonusPrompt: "1 pt Language • +2 pts Song & Original Artist",
    placeholder: "Type Language + Song & Artist...",
    audioFile: "p4_06.m4a",
    demoTrack: "rock",
    answerDisplay: "Language: Hebrew",
    bonusAnswer: "Original: John Denver – Take Me Home, Country Roads",
    funFact: "Co-writers Bill Danoff and Taffy Nivert were actually driving in Maryland—not West Virginia—and considered using 'Massachusetts' before picking 'West Virginia' because it sounded better!"
  },

  // ---------- PART 5: Guess the Song (Translated to Icelandic — 2 songs) ----------
  // Reveal audio filenames: p5_01.m4a, p5_02.m4a (only shown during Reveal!)
  {
    id: "p5_q1",
    part: 5,
    round: "Part 5 • Lost in Translation",
    format: "lyrics",
    scoreOptions: [0, 3],
    prompt: "Which famous song do these translated Icelandic lyrics belong to?",
    bonusPrompt: "3 points for guessing the song!",
    placeholder: "Type the Song Title (and Artist)...",
    lyrics: "„Hann er sveittur í lófunum, hnén hans veik, handleggirnir þungir.\nÞað er nú þegar uppköst á skyrtunni hans, spagettí mömmu.\nHann er taugaóstyrkur, en á yfirborðinu lítur hann út fyrir að vera rólegur og tilbúinn.\nTil að varpa sprengjum, en hann heldur áfram að gleyma.“",
    audioFile: "p5_01.m4a",
    demoTrack: "rock",
    answerDisplay: "Eminem – Lose Yourself",
    bonusAnswer: "",
    funFact: "Eminem wrote the first verse on a scrap of paper during breaks on the set of '8 Mile'—it became the first rap song ever to win an Oscar for Best Original Song!"
  },
  {
    id: "p5_q2",
    part: 5,
    round: "Part 5 • Lost in Translation",
    format: "lyrics",
    scoreOptions: [0, 3],
    prompt: "Which famous song do these translated Icelandic lyrics belong to?",
    bonusPrompt: "3 points for guessing the song!",
    placeholder: "Type the Song Title (and Artist)...",
    lyrics: "„Þetta var aldrei það sem ég hafði ætlað mér\nEkki ætlun mín\nÉg varð svo hugrökk, með drykk í höndunum\nMissti dómgreindina\nÞetta er ekki það sem ég er vön\nVil bara prófa þig\nÉg er forvitinn um þig\nVakti athygli mína“",
    audioFile: "p5_02.m4a",
    demoTrack: "disco",
    answerDisplay: "Katy Perry – I Kissed a Girl",
    bonusAnswer: "",
    funFact: "Katy Perry's 2008 breakout #1 hit spent seven straight weeks at the top of the Billboard Hot 100—and was co-written by Swedish hitmaker Max Martin!"
  },

  // ---------- PART 6: Guess the Song Title (Consonants Only, 15s Timer — 8 titles) ----------
  {
    id: "p6_q1",
    part: 6,
    round: "Part 6 • Consonants Only",
    format: "consonants",
    scoreOptions: [0, 1],
    timerSeconds: 15,
    prompt: "Guess the song title from the consonants alone — you have 15 seconds!",
    bonusPrompt: "1 point for the correct title",
    placeholder: "Type the Song Title...",
    consonants: "BHMNRHPSD",
    answerDisplay: "Bohemian Rhapsody",
    bonusAnswer: "Queen (1975)",
    funFact: "Freddie Mercury recorded the operatic section using so many vocal overdubs that the studio tape nearly wore transparent."
  },
  {
    id: "p6_q2",
    part: 6,
    round: "Part 6 • Consonants Only",
    format: "consonants",
    scoreOptions: [0, 1],
    timerSeconds: 15,
    prompt: "Guess the song title from the consonants alone — you have 15 seconds!",
    bonusPrompt: "1 point for the correct title",
    placeholder: "Type the Song Title...",
    consonants: "HTLCLFRN",
    answerDisplay: "Hotel California",
    bonusAnswer: "Eagles (1976)",
    funFact: "The famous twin-guitar outro by Don Felder and Joe Walsh is consistently voted one of the greatest guitar solos in rock history."
  },
  {
    id: "p6_q3",
    part: 6,
    round: "Part 6 • Consonants Only",
    format: "consonants",
    scoreOptions: [0, 1],
    timerSeconds: 15,
    prompt: "Guess the song title from the consonants alone — you have 15 seconds!",
    bonusPrompt: "1 point for the correct title (Icelandic hit!)",
    placeholder: "Type the Song Title...",
    consonants: "RNGRMÐR",
    answerDisplay: "Rangur maður",
    bonusAnswer: "Sólstrandargæjarnir (1995)",
    funFact: "One of the most iconic Icelandic '90s party anthems—still guaranteed to get everyone singing along!"
  },
  {
    id: "p6_q4",
    part: 6,
    round: "Part 6 • Consonants Only",
    format: "consonants",
    scoreOptions: [0, 1],
    timerSeconds: 15,
    prompt: "Guess the song title from the consonants alone — you have 15 seconds!",
    bonusPrompt: "1 point for the correct title",
    placeholder: "Type the Song Title...",
    consonants: "RLLNGNTHDP",
    answerDisplay: "Rolling in the Deep",
    bonusAnswer: "Adele (2010)",
    funFact: "Adele and Paul Epworth wrote and recorded the demo in a single afternoon the day after she went through a breakup."
  },
  {
    id: "p6_q5",
    part: 6,
    round: "Part 6 • Consonants Only",
    format: "consonants",
    scoreOptions: [0, 1],
    timerSeconds: 15,
    prompt: "Guess the song title from the consonants alone — you have 15 seconds!",
    bonusPrompt: "1 point for the correct title (Icelandic hit!)",
    placeholder: "Type the Song Title...",
    consonants: "HPPPLL",
    answerDisplay: "Hoppípolla",
    bonusAnswer: "Sigur Rós (2005)",
    funFact: "Literally 'jumping into puddles'—it became a worldwide favorite after featuring in BBC's Planet Earth trailers."
  },
  {
    id: "p6_q6",
    part: 6,
    round: "Part 6 • Consonants Only",
    format: "consonants",
    scoreOptions: [0, 1],
    timerSeconds: 15,
    prompt: "Guess the song title from the consonants alone — you have 15 seconds!",
    bonusPrompt: "1 point for the correct title",
    placeholder: "Type the Song Title...",
    consonants: "MRBRGHTSD",
    answerDisplay: "Mr. Brightside",
    bonusAnswer: "The Killers (2003)",
    funFact: "Holds the record for the longest-charting song in UK Official Singles Chart history—spending over 400 weeks in the Top 100!"
  },
  {
    id: "p6_q7",
    part: 6,
    round: "Part 6 • Consonants Only",
    format: "consonants",
    scoreOptions: [0, 1],
    timerSeconds: 15,
    prompt: "Guess the song title from the consonants alone — you have 15 seconds!",
    bonusPrompt: "1 point for the correct title",
    placeholder: "Type the Song Title...",
    consonants: "PRPLRN",
    answerDisplay: "Purple Rain",
    bonusAnswer: "Prince (1984)",
    funFact: "Recorded live at the First Avenue club in Minneapolis in 1983—the album version is nearly 9 minutes long!"
  },
  {
    id: "p6_q8",
    part: 6,
    round: "Part 6 • Consonants Only",
    format: "consonants",
    scoreOptions: [0, 1],
    timerSeconds: 15,
    prompt: "Guess the song title from the consonants alone — you have 15 seconds!",
    bonusPrompt: "1 point for the correct title (Icelandic hit!)",
    placeholder: "Type the Song Title...",
    consonants: "THNKBTTHNGS",
    answerDisplay: "Think About Things",
    bonusAnswer: "Daði Freyr (2020)",
    funFact: "Written by Daði Freyr about his newborn daughter—it went viral worldwide as Iceland's beloved 2020 Eurovision entry."
  },

  // ---------- PART 7: Fill in the Blank (6 questions) ----------
  {
    id: "p7_q1",
    part: 7,
    round: "Part 7 • Fill in the Blank",
    format: "blank",
    scoreOptions: [0, 1],
    prompt: "Fill in the blank!",
    bonusPrompt: "1 point",
    placeholder: "Type the missing word or phrase...",
    blankBefore: "Spice Girls (1996): \"Tell me what you want, what you really, really want... I wanna really, really, really wanna ",
    blankAfter: "!\"",
    answerDisplay: "zigazig ah",
    bonusAnswer: "Spice Girls – Wannabe",
    funFact: "Written in just 30 minutes—it went on to become the best-selling single by a girl group of all time."
  },
  {
    id: "p7_q2",
    part: 7,
    round: "Part 7 • Fill in the Blank",
    format: "blank",
    scoreOptions: [0, 1],
    prompt: "Fill in the blank!",
    bonusPrompt: "1 point",
    placeholder: "Type the missing word...",
    blankBefore: "Bon Jovi (1986): \"Whoa, we're half way there! Whoa-oh, livin' on a ",
    blankAfter: "!\"",
    answerDisplay: "prayer",
    bonusAnswer: "Bon Jovi – Livin' on a Prayer",
    funFact: "Jon Bon Jovi originally didn't like the song and wanted to cut it from the album—Richie Sambora convinced him to keep it!"
  },
  {
    id: "p7_q3",
    part: 7,
    round: "Part 7 • Fill in the Blank",
    format: "blank",
    scoreOptions: [0, 1],
    prompt: "Fill in the blank! (Icelandic band)",
    bonusPrompt: "1 point",
    placeholder: "Type the missing word...",
    blankBefore: "Of Monsters and Men (2011): \"Though the truth may vary, this ",
    blankAfter: " will carry our bodies safe to shore.\"",
    answerDisplay: "ship",
    bonusAnswer: "Of Monsters and Men – Little Talks",
    funFact: "The Icelandic indie-folk band won Músíktilraunir in 2010 and turned 'Little Talks' into a global multi-platinum hit."
  },
  {
    id: "p7_q4",
    part: 7,
    round: "Part 7 • Fill in the Blank",
    format: "blank",
    scoreOptions: [0, 1],
    prompt: "Fill in the blank!",
    bonusPrompt: "1 point",
    placeholder: "Type the missing word...",
    blankBefore: "Oasis (1995): \"I said maybe, you're gonna be the one that saves me... And after all, you're my ",
    blankAfter: ".\"",
    answerDisplay: "wonderwall",
    bonusAnswer: "Oasis – Wonderwall",
    funFact: "Named after George Harrison's 1968 soundtrack album 'Wonderwall Music'—and became the first 1990s song to pass 1 billion streams on Spotify."
  },
  {
    id: "p7_q5",
    part: 7,
    round: "Part 7 • Fill in the Blank",
    format: "blank",
    scoreOptions: [0, 1],
    prompt: "Fill in the blank! (Icelandic icon)",
    bonusPrompt: "1 point",
    placeholder: "Type the missing word...",
    blankBefore: "Björk (1995): \"It's oh so quiet... shhh, shhh! It's oh so still... You're all ",
    blankAfter: ".\"",
    answerDisplay: "alone",
    bonusAnswer: "Björk – It's Oh So Quiet",
    funFact: "Björk's biggest UK chart hit (#4) is actually a cover of Betty Hutton's 1951 big-band novelty track!"
  },
  {
    id: "p7_q6",
    part: 7,
    round: "Part 7 • Fill in the Blank",
    format: "blank",
    scoreOptions: [0, 1],
    prompt: "Fill in the blank!",
    bonusPrompt: "1 point",
    placeholder: "Type the missing word...",
    blankBefore: "Whitney Houston (1987): \"Oh, I wanna dance with somebody, I wanna feel the ",
    blankAfter: " with somebody!\"",
    answerDisplay: "heat",
    bonusAnswer: "Whitney Houston – I Wanna Dance with Somebody",
    funFact: "Won Whitney Houston the Grammy for Best Female Pop Vocal Performance and remains an undefeated New Year's Eve dancefloor staple."
  }
];
