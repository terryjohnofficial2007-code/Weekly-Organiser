export type QuoteCategory = 'Mathematician' | 'Scientist' | 'Anime';

export interface OpeningQuote {
  id: string;
  text: string;
  author: string;
  source?: string;
  category: QuoteCategory;
}

export const OPENING_QUOTES: OpeningQuote[] = [
  // Mathematicians
  {
    id: 'math-mirzakhani',
    text: 'The beauty of mathematics only shows itself to more patient followers.',
    author: 'Maryam Mirzakhani',
    category: 'Mathematician',
  },
  {
    id: 'math-lovelace',
    text: 'That brain of mine is something more than merely mortal, as time will show.',
    author: 'Ada Lovelace',
    category: 'Mathematician',
  },
  {
    id: 'math-gauss',
    text: 'It is not knowledge, but the act of learning, not possession but the act of getting there, which grants the greatest enjoyment.',
    author: 'Carl Friedrich Gauss',
    category: 'Mathematician',
  },
  {
    id: 'math-turing',
    text: 'We can only see a short distance ahead, but we can see plenty there that needs to be done.',
    author: 'Alan Turing',
    category: 'Mathematician',
  },
  {
    id: 'math-noether',
    text: 'My methods are really methods of working and thinking; this is why they have crept in everywhere anonymously.',
    author: 'Emmy Noether',
    category: 'Mathematician',
  },
  {
    id: 'math-polya',
    text: 'If there is a problem you cannot solve, then there is an easier problem you can solve: find it.',
    author: 'George Pólya',
    category: 'Mathematician',
  },
  {
    id: 'math-tao',
    text: 'Consistency and patience in small steps often accomplish what brilliance alone cannot.',
    author: 'Terence Tao',
    category: 'Mathematician',
  },

  // Scientists
  {
    id: 'sci-curie',
    text: 'Nothing in life is to be feared, it is only to be understood. Now is the time to understand more, so that we may fear less.',
    author: 'Marie Curie',
    category: 'Scientist',
  },
  {
    id: 'sci-feynman',
    text: 'Study hard what interests you the most in the most undisciplined, irreverent and original manner possible.',
    author: 'Richard Feynman',
    category: 'Scientist',
  },
  {
    id: 'sci-einstein',
    text: 'Life is like riding a bicycle. To keep your balance, you must keep moving.',
    author: 'Albert Einstein',
    category: 'Scientist',
  },
  {
    id: 'sci-sagan',
    text: 'Somewhere, something incredible is waiting to be known.',
    author: 'Carl Sagan',
    category: 'Scientist',
  },
  {
    id: 'sci-franklin',
    text: 'Science and everyday life cannot and should not be separated.',
    author: 'Rosalind Franklin',
    category: 'Scientist',
  },
  {
    id: 'sci-johnson',
    text: 'Like what you do, and then you will do your best.',
    author: 'Katherine Johnson',
    category: 'Scientist',
  },
  {
    id: 'sci-newton',
    text: 'If I have seen further it is by standing on the shoulders of Giants.',
    author: 'Isaac Newton',
    category: 'Scientist',
  },

  // Anime Characters
  {
    id: 'anime-senku',
    text: 'There is nothing science cannot explain. Step by step, millimeter by millimeter, we will figure it out.',
    author: 'Senku Ishigami',
    source: 'Dr. Stone',
    category: 'Anime',
  },
  {
    id: 'anime-rocklee',
    text: 'A dropout will beat a genius through hard work.',
    author: 'Rock Lee',
    source: 'Naruto',
    category: 'Anime',
  },
  {
    id: 'anime-kamina',
    text: 'Believe in the me that believes in you.',
    author: 'Kamina',
    source: 'Gurren Lagann',
    category: 'Anime',
  },
  {
    id: 'anime-levi',
    text: 'The only thing we are allowed to do is believe that we will not regret the choice we made.',
    author: 'Levi Ackerman',
    source: 'Attack on Titan',
    category: 'Anime',
  },
  {
    id: 'anime-zoro',
    text: 'When the world shoves you around, you just gotta stand up and shove back. It is not like somebody is gonna save you if you start babbling excuses.',
    author: 'Roronoa Zoro',
    source: 'One Piece',
    category: 'Anime',
  },
  {
    id: 'anime-naruto',
    text: 'Hard work is worthless for those that do not believe in themselves.',
    author: 'Naruto Uzumaki',
    source: 'Naruto',
    category: 'Anime',
  },
  {
    id: 'anime-allmight',
    text: 'Whether you win or lose, looking back and learning from your experience is a part of life.',
    author: 'All Might',
    source: 'My Hero Academia',
    category: 'Anime',
  },
  {
    id: 'anime-spike',
    text: 'Whatever happens, happens.',
    author: 'Spike Spiegel',
    source: 'Cowboy Bebop',
    category: 'Anime',
  },
];

const QUEUE_STORAGE_KEY = 'planner_quote_rotation_queue';
const LAST_QUOTE_STORAGE_KEY = 'planner_last_quote_id';

function shuffleIds(ids: string[]): string[] {
  const arr = [...ids];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Picks the next quote from a persisted shuffled deck in localStorage so
 * every time the user opens the app, a fresh quote appears without immediate repeats.
 */
export function pickNextOpeningQuote(excludeId?: string): OpeningQuote {
  try {
    const allIds = OPENING_QUOTES.map((q) => q.id);
    const lastId = excludeId || localStorage.getItem(LAST_QUOTE_STORAGE_KEY) || '';
    const rawQueue = localStorage.getItem(QUEUE_STORAGE_KEY);
    let queue: string[] = rawQueue ? (JSON.parse(rawQueue) as string[]) : [];

    // Filter out any stale ids
    const validSet = new Set(allIds);
    queue = queue.filter((id) => validSet.has(id));

    if (queue.length === 0) {
      queue = shuffleIds(allIds);
      // Ensure we never show the exact same quote back-to-back across deck resets
      if (queue.length > 1 && queue[0] === lastId) {
        const swapIdx = 1 + Math.floor(Math.random() * (queue.length - 1));
        [queue[0], queue[swapIdx]] = [queue[swapIdx], queue[0]];
      }
    }

    const nextId = queue.shift()!;
    localStorage.setItem(QUEUE_STORAGE_KEY, JSON.stringify(queue));
    localStorage.setItem(LAST_QUOTE_STORAGE_KEY, nextId);

    return OPENING_QUOTES.find((q) => q.id === nextId) || OPENING_QUOTES[0];
  } catch {
    const idx = Math.floor(Math.random() * OPENING_QUOTES.length);
    return OPENING_QUOTES[idx];
  }
}
