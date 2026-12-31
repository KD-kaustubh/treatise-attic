import type { Book } from "./api";

/** Genres are many and small, so the shop groups them into labelled shelves, each bound in its own cloth. */
export const SHELVES = [
  { slug: "novels", name: "Contemporary novels", cloth: "navy", genres: ["Literary Fiction", "Coming-of-age", "Chick Lit"] },
  { slug: "classics", name: "Classics", cloth: "brick", genres: ["Classic"] },
  { slug: "past", name: "Set in the past", cloth: "plum", genres: ["Historical Fiction", "Alternate History", "Western"] },
  { slug: "love", name: "Love and growing up", cloth: "red", genres: ["Love Story", "Young Adult", "Paranormal Romance"] },
  { slug: "crime", name: "Crime and suspense", cloth: "slate", genres: ["Crime", "Mystery", "Thriller", "Political Thriller", "Suspense", "Horror", "True Crime"] },
  { slug: "worlds", name: "Myths and other worlds", cloth: "teal", genres: ["Fantasy", "Mythology", "Science Fiction", "Dystopian"] },
  { slug: "children", name: "Children's and comics", cloth: "turmeric", genres: ["Children's", "Picture Book", "Fairytale", "Comic Book", "Graphic Novel", "Action and Adventure"] },
  { slug: "stories", name: "Stories, plays and poems", cloth: "green", genres: ["Anthology", "Drama", "Poetry"] },
  { slug: "history", name: "History and politics", cloth: "ochre", genres: ["History", "Politics and Economics", "Defence"] },
  { slug: "lives", name: "Lives and journeys", cloth: "indigo", genres: ["Autobiography", "Biography", "Memoir", "Travel", "Guides", "Sports and Leisure", "Humour"] },
  { slug: "ideas", name: "Ideas and faith", cloth: "olive", genres: ["Essays", "Philosophy", "Religion and Spirituality"] },
  { slug: "science", name: "Science, study and work", cloth: "cocoa", genres: ["Science", "Maths", "Textbooks", "Business", "Health and Fitness", "Dictionary"] },
  { slug: "more", name: "Everything else", cloth: "grey", genres: [] },
] as const;
export type ShelfInfo = (typeof SHELVES)[number];

const byGenre = new Map<string, ShelfInfo>(SHELVES.flatMap((s) => s.genres.map((g) => [g.toLowerCase(), s] as const)));

/** An owner can type any genre, so an unknown one goes on the last shelf. */
export const shelfOf = (genre: string) => byGenre.get(genre.toLowerCase()) ?? SHELVES[SHELVES.length - 1];

/** Cards tucked among the books. Every one is a plain fact about the stock. */
export const CARDS: { slug: string; on: ShelfInfo["slug"]; title: string; note: string; test: (b: Book) => boolean }[] = [
  { slug: "evening", on: "novels", title: "For one evening", note: "under 200 pages", test: (b) => b.pages !== null && b.pages < 200 },
  { slug: "before-1947", on: "classics", title: "Before Independence", note: "first published before 1947", test: (b) => b.year !== null && b.year < 1947 },
  { slug: "250", on: "love", title: "₹250 or less", note: "at pocket-money prices", test: (b) => b.price <= 250 },
  { slug: "big", on: "worlds", title: "Bring a bigger bag", note: "over 700 pages", test: (b) => b.pages !== null && b.pages > 700 },
  { slug: "hindi", on: "stories", title: "हिन्दी में", note: "in Hindi", test: (b) => /\p{Script=Devanagari}/u.test(b.title) },
  { slug: "last", on: "lives", title: "Last copy", note: "with one copy left", test: (b) => b.stock === 1 },
];
