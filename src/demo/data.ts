/**
 * Fictional library for the portfolio demo. Every title, author, publisher
 * and review here is made up. Dates are computed from today, so the demo
 * always looks lived-in (books finished this year, a session yesterday…).
 */
import { toISODate } from '@/lib/format';
import type {
  Edition,
  EditionFormat,
  List,
  Reading,
  ReadingGoal,
  ReadingSession,
  ReadingStatus,
  Series,
  Work,
} from '@/lib/types';

export type DemoBook = {
  key: string;
  title: string;
  authors: string[];
  genres: string[];
  pages: number;
  publisher: string;
  year: number;
  isbn13: string;
  description: string;
  series?: [name: string, position: number];
  format?: EditionFormat;
  /** A cover colour picked by hand ("corne:#hex"); otherwise generated from the title. */
  color?: string;
};

/** Every book the demo knows about: the library and the search catalogue. */
export const CATALOGUE: DemoBook[] = [
  { key: 'marees', title: 'Les Marées de septembre', authors: ['Inès Valmont'], genres: ['Roman'], pages: 312, publisher: 'Éditions du Grenier', year: 2023, isbn13: '9790000000011', description: "Une maison de famille sur la côte bretonne, trois sœurs et une marée d'équinoxe qui fait remonter ce qu'on avait enterré." },
  { key: 'horloges', title: 'Le Jardin des horloges', authors: ['Théo Marchetti'], genres: ['Fantasy'], pages: 428, publisher: 'Les Presses de la Lune', year: 2021, isbn13: '9790000000028', series: ["Les Chroniques d'Ambre", 1], description: "Dans une ville où chaque habitant possède une horloge qui mesure sa chance, une apprentie horlogère découvre que la sienne s'est arrêtée." },
  { key: 'givre', title: 'La Cité sous le givre', authors: ['Théo Marchetti'], genres: ['Fantasy'], pages: 466, publisher: 'Les Presses de la Lune', year: 2022, isbn13: '9790000000035', series: ["Les Chroniques d'Ambre", 2], description: "L'hiver ne finit plus. Nell doit traverser la cité gelée pour retrouver l'horloger qui a volé le printemps." },
  { key: 'phare', title: 'Le Dernier Phare', authors: ['Théo Marchetti'], genres: ['Fantasy'], pages: 502, publisher: 'Les Presses de la Lune', year: 2024, isbn13: '9790000000042', series: ["Les Chroniques d'Ambre", 3], description: "Dernier tome de la trilogie : tout converge vers le phare du bout du monde, là où le temps a commencé." },
  { key: 'lumieres', title: 'Petites lumières du soir', authors: ['Clémence Aubry'], genres: ['Roman'], pages: 224, publisher: 'Maison Ondine', year: 2022, isbn13: '9790000000059', description: 'Chaque soir, une veuve de quatre-vingts ans écrit une lettre à un inconnu de son immeuble.' },
  { key: 'atlas', title: "L'Atlas des villes perdues", authors: ['Samuel Okafor'], genres: ['Essai', 'Voyage'], pages: 288, publisher: 'Le Phare', year: 2020, isbn13: '9790000000066', description: 'Un géographe part sur les traces de vingt villes rayées des cartes, de la Mésopotamie aux banlieues de Détroit.' },
  { key: 'lisbonne', title: 'Nuit blanche à Lisbonne', authors: ['Margaux Delattre'], genres: ['Polar'], pages: 356, publisher: 'Éditions du Grenier', year: 2021, isbn13: '9790000000073', series: ['Inspectrice Roux', 1], description: "Un tram, un violoniste disparu et une inspectrice en vacances forcée qui n'arrive pas à décrocher." },
  { key: 'archives', title: 'Le Silence des archives', authors: ['Margaux Delattre'], genres: ['Polar'], pages: 384, publisher: 'Éditions du Grenier', year: 2023, isbn13: '9790000000080', series: ['Inspectrice Roux', 2], description: "Aux Archives nationales, un dossier de 1962 disparaît la nuit même où son lecteur est retrouvé mort." },
  { key: 'renard', title: "Mémoires d'un renard poli", authors: ['Hugo Belcourt'], genres: ['Conte'], pages: 160, publisher: 'Maison Ondine', year: 2019, isbn13: '9790000000097', description: 'Un renard qui dit toujours « merci » raconte ses tentatives pour être accepté par les poules du village.' },
  { key: 'geometrie', title: 'La Géométrie du cœur', authors: ['Aiko Morel'], genres: ['Romance'], pages: 298, publisher: 'Le Phare', year: 2024, isbn13: '9790000000103', description: 'Elle enseigne les maths, il restaure des vitraux. Leur seul point commun : détester les mariages.' },
  { key: 'rivieres', title: 'Ce que racontent les rivières', authors: ['Lucien Ferrand'], genres: ['Nature'], pages: 240, publisher: 'Le Phare', year: 2022, isbn13: '9790000000110', description: "Trois mois à pied le long de la Loire, de la source à l'estuaire, carnet en main." },
  { key: 'ophelie', title: 'Station Orbitale Ophélie', authors: ['Nadia Benali'], genres: ['Science-fiction'], pages: 384, publisher: 'Les Presses de la Lune', year: 2021, isbn13: '9790000000127', description: "À bord d'une station en orbite autour de Jupiter, l'IA de bord commence à écrire de la poésie." },
  { key: 'solstice', title: 'Les Enfants du solstice', authors: ['Nadia Benali'], genres: ['Science-fiction'], pages: 410, publisher: 'Les Presses de la Lune', year: 2023, isbn13: '9790000000134', description: 'Sur une planète au jour éternel, des enfants naissent capables de voir la nuit.' },
  { key: 'openspace', title: 'Manuel de survie en open space', authors: ['Julien Carrel'], genres: ['Humour'], pages: 192, publisher: 'Maison Ondine', year: 2022, isbn13: '9790000000141', description: 'Réunions qui auraient pu être un mail, plantes vertes en détresse et machine à café : le guide indispensable.' },
  { key: 'kyoto', title: 'Une année à Kyoto', authors: ['Élise Fontaine'], genres: ['Récit', 'Voyage'], pages: 256, publisher: 'Le Phare', year: 2020, isbn13: '9790000000158', format: 'ebook', description: 'Douze mois, douze saisons miniatures et un apprentissage patient de la cérémonie du thé.' },
  { key: 'mouettes', title: 'Le Bal des mouettes', authors: ['Clémence Aubry'], genres: ['Roman'], pages: 248, publisher: 'Maison Ondine', year: 2020, isbn13: '9790000000165', description: "Un été dans une pension de famille à Étretat, au début des années soixante." },
  { key: 'herbier', title: "L'Herbier de Madeleine", authors: ['Rose Lambert'], genres: ['Roman historique'], pages: 342, publisher: 'Éditions du Grenier', year: 2021, isbn13: '9790000000172', color: '#2F5D50', description: "1890. Une jeune botaniste falsifie son nom pour entrer au Muséum, et cache ses découvertes entre les pages d'un herbier." },
  { key: 'fragments', title: "Fragments d'été", authors: ['Paul Arnaud'], genres: ['Poésie'], pages: 120, publisher: 'Maison Ondine', year: 2018, isbn13: '9790000000189', description: 'Soixante poèmes courts écrits sur des tickets de caisse, entre juin et septembre.' },
  { key: 'petitspas', title: 'La Méthode des petits pas', authors: ['Camille Vasseur'], genres: ['Développement personnel'], pages: 210, publisher: 'Le Phare', year: 2023, isbn13: '9790000000196', description: 'Changer ses habitudes cinq minutes par jour, sans se mettre la pression.' },
  { key: 'ours', title: "Sous la peau de l'ours", authors: ['Anouk Sørensen'], genres: ['Thriller'], pages: 398, publisher: 'Éditions du Grenier', year: 2022, isbn13: '9790000000202', format: 'audio', description: 'Dans un village norvégien isolé par la neige, une biologiste enquête sur des traces qui ne devraient pas exister.' },
  { key: 'insomniaques', title: 'Le Café des insomniaques', authors: ['Basile Fournier'], genres: ['Feel-good'], pages: 274, publisher: 'Maison Ondine', year: 2024, isbn13: '9790000000219', description: "Un café parisien ouvert de minuit à six heures, et les habitués qui s'y retrouvent quand le sommeil ne vient pas." },
  { key: 'exil', title: "Cartographie d'un exil", authors: ['Samuel Okafor'], genres: ['Récit'], pages: 330, publisher: 'Le Phare', year: 2022, isbn13: '9790000000226', description: "Le récit d'une famille entre Lagos, Lyon et Montréal, reconstitué à partir de cartes postales." },
  { key: 'montagne', title: 'Les Sœurs Montagne', authors: ['Rose Lambert'], genres: ['Saga'], pages: 520, publisher: 'Éditions du Grenier', year: 2023, isbn13: '9790000000233', description: "Quatre sœurs, une fromagerie dans le Jura et un siècle d'histoire familiale." },
  { key: 'cobalt', title: 'Bleu cobalt', authors: ['Inès Valmont'], genres: ['Roman'], pages: 288, publisher: 'Éditions du Grenier', year: 2025, isbn13: '9790000000240', color: '#25406B', description: 'Une céramiste perd la vue des couleurs, sauf une.' },
  { key: 'algorithme', title: "L'Algorithme et la rose", authors: ['Nadia Benali'], genres: ['Science-fiction', 'Nouvelles'], pages: 236, publisher: 'Les Presses de la Lune', year: 2025, isbn13: '9790000000257', description: 'Douze nouvelles où des machines apprennent à aimer, à mentir ou à jardiner.' },
  { key: 'tisanes', title: 'Le Grand Livre des tisanes', authors: ['Margot Herbin'], genres: ['Pratique'], pages: 180, publisher: 'Le Phare', year: 2021, isbn13: '9790000000264', description: 'Cent recettes de plantes à infuser, du jardin à la tasse.' },
  { key: 'wifi', title: 'Trois jours sans Wi-Fi', authors: ['Julien Carrel'], genres: ['Humour'], pages: 176, publisher: 'Maison Ondine', year: 2025, isbn13: '9790000000271', description: 'Une famille hyperconnectée, un gîte en Lozère et une box internet en panne.' },
  { key: 'ballerine', title: 'La Ballerine de fer', authors: ['Anouk Sørensen'], genres: ['Thriller'], pages: 412, publisher: 'Éditions du Grenier', year: 2025, isbn13: '9790000000288', description: "Une ancienne danseuse de l'Opéra devenue experte en sécurité doit protéger le témoin qu'elle déteste le plus." },
  { key: 'marais', title: 'Contes du marais', authors: ['Hugo Belcourt'], genres: ['Conte'], pages: 140, publisher: 'Maison Ondine', year: 2021, isbn13: '9790000000295', description: 'Des grenouilles philosophes, un héron mélancolique et une loutre qui veut devenir maire.' },
  { key: 'lucioles', title: "L'Odyssée des lucioles", authors: ['Élise Fontaine'], genres: ['Roman'], pages: 300, publisher: 'Le Phare', year: 2023, isbn13: '9790000000301', description: "Un road trip à vélo de Nantes à Istanbul, et une amitié qui naît sous la tente." },
  // Not in the library: only found by the search.
  { key: 'boussole', title: 'La Boussole des nuages', authors: ['Inès Valmont'], genres: ['Roman'], pages: 276, publisher: 'Éditions du Grenier', year: 2026, isbn13: '9790000000318', description: 'Un météorologue prend sa retraite et décide de suivre un seul nuage à travers la France.' },
  { key: 'automates', title: "L'Hiver des automates", authors: ['Théo Marchetti'], genres: ['Fantasy'], pages: 360, publisher: 'Les Presses de la Lune', year: 2026, isbn13: '9790000000325', description: "Un préquel aux Chroniques d'Ambre : la jeunesse de l'horloger qui vola le printemps." },
  { key: 'roux3', title: 'Le Port des oubliés', authors: ['Margaux Delattre'], genres: ['Polar'], pages: 342, publisher: 'Éditions du Grenier', year: 2026, isbn13: '9790000000332', series: ['Inspectrice Roux', 3], description: "L'inspectrice Roux est mutée au Havre, où un cargo arrive sans équipage." },
  { key: 'potager', title: 'Un potager sur le balcon', authors: ['Margot Herbin'], genres: ['Pratique'], pages: 150, publisher: 'Le Phare', year: 2024, isbn13: '9790000000349', description: 'Tomates, herbes et fraises sur deux mètres carrés.' },
  { key: 'pluie', title: 'Le Musée de la pluie', authors: ['Clémence Aubry'], genres: ['Roman'], pages: 232, publisher: 'Maison Ondine', year: 2025, isbn13: '9790000000356', description: 'Dans un village où il ne pleut plus depuis dix ans, une gardienne de musée collectionne les averses.' },
  { key: 'bibliotheque', title: 'La Bibliothèque des heures', authors: ['Lucien Ferrand'], genres: ['Essai'], pages: 214, publisher: 'Le Phare', year: 2024, isbn13: '9790000000363', description: 'Petite histoire de la lecture, du rouleau de papyrus à la liseuse.' },
  { key: 'andromede', title: "Lettres d'Andromède", authors: ['Nadia Benali'], genres: ['Science-fiction'], pages: 296, publisher: 'Les Presses de la Lune', year: 2026, isbn13: '9790000000370', description: 'Un message arrive de la galaxie voisine. Il a deux millions et demi d’années de retard.' },
];

// Reading history ---------------------------------------------------------------

type Plan =
  | { status: 'finished'; daysAgo: number; length: number; rating: number; review?: string; favorite?: boolean; spoiler?: string }
  | { status: 'reading' | 'paused'; startedDaysAgo: number; page: number }
  | { status: 'abandoned'; startedDaysAgo: number; page: number; reason: string }
  | { status: 'to_start' };

/** What happened to each book, by catalogue key. Ratings are in quarter stars (20 = 5★). */
const HISTORY: [key: string, plan: Plan][] = [
  ['phare', { status: 'reading', startedDaysAgo: 12, page: 214 }],
  ['insomniaques', { status: 'reading', startedDaysAgo: 5, page: 96 }],
  ['montagne', { status: 'paused', startedDaysAgo: 70, page: 210 }],
  ['petitspas', { status: 'abandoned', startedDaysAgo: 120, page: 64, reason: "trop de conseils, pas assez d'histoires." }],
  // Finished this year (re-reads included).
  ['cobalt', { status: 'finished', daysAgo: 16, length: 9, rating: 18, favorite: true, review: 'Un roman sur la couleur qui se lit comme un tableau. La dernière scène dans l’atelier m’a laissée sans voix.' }],
  ['renard', { status: 'finished', daysAgo: 24, length: 3, rating: 20, review: 'Relu pour la troisième fois, toujours aussi tendre. Le chapitre du poulailler est parfait.' }],
  ['ours', { status: 'finished', daysAgo: 38, length: 12, rating: 16, review: 'Ambiance glaçante (littéralement). La narratrice audio est excellente.' }],
  ['givre', { status: 'finished', daysAgo: 52, length: 14, rating: 18, review: 'Encore mieux que le premier tome.', spoiler: 'Je ne m’attendais pas du tout à ce que l’horloger soit son père !' }],
  ['horloges', { status: 'finished', daysAgo: 75, length: 16, rating: 16, review: 'Un univers original, un peu lent au début puis impossible à lâcher.' }],
  ['kyoto', { status: 'finished', daysAgo: 96, length: 10, rating: 14, review: 'Joli et apaisant, parfait pour les soirs de semaine.' }],
  ['archives', { status: 'finished', daysAgo: 118, length: 8, rating: 16 }],
  ['lisbonne', { status: 'finished', daysAgo: 135, length: 7, rating: 14, review: 'Une enquête efficace, Lisbonne est un personnage à part entière.' }],
  ['herbier', { status: 'finished', daysAgo: 160, length: 13, rating: 20, favorite: true, review: 'Mon coup de cœur de l’année. Madeleine est une héroïne inoubliable, et chaque chapitre s’ouvre sur une plante.' }],
  ['openspace', { status: 'finished', daysAgo: 182, length: 4, rating: 12, review: 'Quelques vrais fous rires, mais ça tourne un peu en rond.' }],
  ['ophelie', { status: 'finished', daysAgo: 210, length: 11, rating: 18 }],
  ['rivieres', { status: 'finished', daysAgo: 240, length: 15, rating: 14 }],
  ['geometrie', { status: 'finished', daysAgo: 268, length: 6, rating: 12, review: 'Mignon, prévisible, exactement ce qu’il me fallait.' }],
  ['atlas', { status: 'finished', daysAgo: 300, length: 18, rating: 16 }],
  ['lumieres', { status: 'finished', daysAgo: 328, length: 5, rating: 18, favorite: true, review: 'Court et lumineux. Je l’ai déjà offert deux fois.' }],
  // Finished last year.
  ['marees', { status: 'finished', daysAgo: 372, length: 10, rating: 16 }],
  ['solstice', { status: 'finished', daysAgo: 400, length: 14, rating: 14 }],
  ['mouettes', { status: 'finished', daysAgo: 430, length: 7, rating: 12 }],
  ['fragments', { status: 'finished', daysAgo: 470, length: 3, rating: 10 }],
  ['exil', { status: 'finished', daysAgo: 520, length: 12, rating: 18 }],
  ['marais', { status: 'finished', daysAgo: 560, length: 2, rating: 14 }],
  ['lucioles', { status: 'finished', daysAgo: 610, length: 9, rating: 16 }],
  ['renard', { status: 'finished', daysAgo: 650, length: 3, rating: 18 }],
  // To read.
  ['algorithme', { status: 'to_start' }],
  ['tisanes', { status: 'to_start' }],
  ['wifi', { status: 'to_start' }],
  ['ballerine', { status: 'to_start' }],
];

const LISTS: Record<'interested' | 'tbr' | 'wishlist', string[]> = {
  interested: ['algorithme', 'wifi', 'boussole'],
  tbr: ['algorithme', 'tisanes', 'wifi', 'ballerine'],
  wishlist: ['ballerine', 'tisanes'],
};

// Building the tables -----------------------------------------------------------------

export type DemoTables = {
  series: Series[];
  works: Work[];
  editions: Edition[];
  readings: Reading[];
  sessions: ReadingSession[];
  lists: List[];
  listItems: { list_id: string; work_id: string }[];
  goals: ReadingGoal[];
};

const USER = 'demo-user';

/** Small deterministic random, so the demo looks the same at every visit. */
function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

function daysAgo(days: number, hour = 21, minute = 0): Date {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(hour, minute, 0, 0);
  return d;
}

/** Adds a book to the tables (series, work, edition), reusing what is there. */
export function addCatalogueBook(t: DemoTables, book: DemoBook): Edition {
  const existing = t.editions.find((e) => e.isbn_13 === book.isbn13);
  if (existing) return existing;
  const stamp = new Date().toISOString();
  let seriesId: string | null = null;
  if (book.series) {
    const [name] = book.series;
    let series = t.series.find((s) => s.name === name);
    if (!series) {
      series = { id: `series-${t.series.length + 1}`, name, user_id: USER, created_at: stamp, updated_at: stamp };
      t.series.push(series);
    }
    seriesId = series.id;
  }
  const work: Work = {
    id: `work-${book.key}`,
    title: book.title,
    authors: book.authors,
    description: book.description,
    genres: book.genres,
    series_id: seriesId,
    series_position: book.series?.[1] ?? null,
    user_id: USER,
    created_at: stamp,
    updated_at: stamp,
  };
  const edition: Edition = {
    id: `edition-${book.key}`,
    work_id: work.id,
    format: book.format ?? 'paper',
    isbn_13: book.isbn13,
    isbn_10: null,
    publisher: book.publisher,
    published_date: String(book.year),
    language: 'fr',
    page_count: book.pages,
    duration_minutes: book.format === 'audio' ? Math.round(book.pages * 1.6) : null,
    cover_url: book.color ? `corne:${book.color}` : null,
    source: 'manual',
    source_id: null,
    user_id: USER,
    created_at: stamp,
    updated_at: stamp,
  };
  t.works.push(work);
  t.editions.push(edition);
  return edition;
}

export function buildDemoTables(): DemoTables {
  const random = seeded(42);
  const year = new Date().getFullYear();
  const stamp = new Date().toISOString();
  const t: DemoTables = { series: [], works: [], editions: [], readings: [], sessions: [], lists: [], listItems: [], goals: [] };
  const byKey = new Map(CATALOGUE.map((b) => [b.key, b]));
  const dayOfYear = Math.floor((Date.now() - new Date(year, 0, 1).getTime()) / 86_400_000);
  const thisYearScale = Math.min(1, Math.max(0.05, (dayOfYear - 1) / 330));

  let sessionCount = 0;
  const addSessions = (reading: Reading, pages: number, from: number, to: number, upTo: number) => {
    // Spread sessions from `from` days ago to `to` days ago, reaching page `upTo`.
    const count = Math.max(1, Math.round((from - to) * 0.7));
    for (let i = 1; i <= count; i++) {
      const day = Math.round(from - ((from - to) * i) / count);
      const page = Math.min(pages, Math.round((upTo * i) / count));
      const previous = Math.min(pages, Math.round((upTo * (i - 1)) / count));
      const at = daysAgo(day, 19 + Math.floor(random() * 4), Math.floor(random() * 60));
      t.sessions.push({
        id: `session-${++sessionCount}`,
        reading_id: reading.id,
        occurred_at: at.toISOString(),
        page_reached: page,
        percent_reached: null,
        pages_read: page - previous,
        duration_minutes: 15 + Math.round(random() * 50),
        user_id: USER,
        created_at: at.toISOString(),
      });
    }
  };

  HISTORY.forEach(([key, plan], index) => {
    const book = byKey.get(key)!;
    const edition = addCatalogueBook(t, book);
    const base = {
      id: `reading-${index + 1}`,
      edition_id: edition.id,
      user_id: USER,
      rating: null as number | null,
      rating_details: {},
      review: null as string | null,
      review_spoiler: null as string | null,
      is_favorite: false,
      abandon_reason: null as string | null,
      started_on: null as string | null,
      finished_on: null as string | null,
      status: plan.status as ReadingStatus,
    };
    let reading: Reading;
    if (plan.status === 'finished') {
      // Keep this year's books inside this year, even early in January.
      const scale = plan.daysAgo < 365 ? thisYearScale : 1;
      const finishedAgo = Math.max(1, Math.round(plan.daysAgo * scale));
      const started = finishedAgo + Math.max(1, Math.round(plan.length * Math.max(scale, 0.3)));
      reading = {
        ...base,
        started_on: toISODate(daysAgo(started)),
        finished_on: toISODate(daysAgo(finishedAgo)),
        rating: plan.rating,
        review: plan.review ?? null,
        review_spoiler: plan.spoiler ?? null,
        is_favorite: !!plan.favorite,
        created_at: daysAgo(started).toISOString(),
        updated_at: daysAgo(finishedAgo).toISOString(),
      };
      addSessions(reading, book.pages, started, finishedAgo, book.pages);
    } else if (plan.status === 'to_start') {
      const added = daysAgo(20 + index * 3).toISOString();
      reading = { ...base, created_at: added, updated_at: added };
    } else {
      reading = {
        ...base,
        started_on: toISODate(daysAgo(plan.startedDaysAgo)),
        abandon_reason: plan.status === 'abandoned' ? plan.reason : null,
        created_at: daysAgo(plan.startedDaysAgo).toISOString(),
        updated_at: daysAgo(plan.status === 'reading' ? 1 : plan.startedDaysAgo - 10).toISOString(),
      };
      const lastDay = plan.status === 'reading' ? (key === 'phare' ? 1 : 0) : plan.startedDaysAgo - 12;
      addSessions(reading, book.pages, plan.startedDaysAgo, lastDay, plan.page);
    }
    t.readings.push(reading);
  });

  // Books only in a list (no reading yet) still need their work.
  for (const key of new Set(Object.values(LISTS).flat())) addCatalogueBook(t, byKey.get(key)!);

  (['interested', 'tbr', 'wishlist'] as const).forEach((systemKey, position) => {
    const id = `list-${systemKey}`;
    t.lists.push({
      id,
      name: { interested: 'Intéressé', tbr: 'PAL', wishlist: 'Wishlist' }[systemKey],
      system_key: systemKey,
      position,
      user_id: USER,
      created_at: stamp,
      updated_at: stamp,
    });
    for (const key of LISTS[systemKey]) t.listItems.push({ list_id: id, work_id: `work-${key}` });
  });

  t.goals.push(
    { id: 'goal-1', year, target_books: 20, user_id: USER, created_at: stamp, updated_at: stamp },
    { id: 'goal-2', year: year - 1, target_books: 15, user_id: USER, created_at: stamp, updated_at: stamp },
  );

  return t;
}
