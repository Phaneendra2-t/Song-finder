export interface GenreCategory {
  id: string;
  label: string;
  subtitle: string;
  gradient: string;
}

export const GENRE_CATEGORIES: GenreCategory[] = [
  { id: "pop", label: "Pop", subtitle: "Chart toppers & synth-pop", gradient: "from-pink-500/25 to-purple-500/20" },
  { id: "bollywood", label: "Bollywood", subtitle: "Classic to latest Hindi hits", gradient: "from-amber-500/25 to-rose-500/20" },
  { id: "rock", label: "Rock", subtitle: "Classic rock & modern anthems", gradient: "from-red-500/25 to-orange-500/20" },
  { id: "hip-hop", label: "Hip-Hop & Rap", subtitle: "90s legends to 2024 bangers", gradient: "from-yellow-500/25 to-amber-600/20" },
  { id: "r&b", label: "R&B & Soul", subtitle: "Smooth vocals & Motown soul", gradient: "from-violet-500/25 to-indigo-500/20" },
  { id: "indie", label: "Indie & Alt", subtitle: "Dreamy, acoustic & alternative", gradient: "from-teal-500/25 to-emerald-500/20" },
  { id: "electronic", label: "EDM & Dance", subtitle: "House, synth & festival drops", gradient: "from-cyan-500/25 to-blue-500/20" },
  { id: "punjabi", label: "Punjabi", subtitle: "Modern beats & Bhangra", gradient: "from-orange-500/25 to-yellow-500/20" },
  { id: "k-pop", label: "K-Pop", subtitle: "Global Korean pop hits", gradient: "from-fuchsia-500/25 to-pink-500/20" },
  { id: "j-pop", label: "J-Pop", subtitle: "Anime & Japanese pop", gradient: "from-rose-500/25 to-indigo-500/20" },
  { id: "latin", label: "Latin & Reggaeton", subtitle: "Spanish & tropical rhythms", gradient: "from-lime-500/25 to-emerald-500/20" },
  { id: "jazz", label: "Jazz & Blues", subtitle: "Timeless swing & blue notes", gradient: "from-sky-500/25 to-slate-500/20" },
  { id: "classical", label: "Classical", subtitle: "Piano, orchestral & timeless", gradient: "from-indigo-500/25 to-purple-500/20" },
  { id: "folk", label: "Folk & Acoustic", subtitle: "Warm strings & storytelling", gradient: "from-emerald-500/25 to-teal-500/20" },
  { id: "afrobeats", label: "Afrobeats & Reggae", subtitle: "Groovy island & Afro rhythms", gradient: "from-green-500/25 to-lime-500/20" },
  { id: "metal", label: "Metal & Punk", subtitle: "Heavy riffs & high intensity", gradient: "from-zinc-500/30 to-red-600/20" },
  { id: "country", label: "Country", subtitle: "Heartland classics & modern", gradient: "from-amber-600/25 to-orange-500/20" },
  { id: "lofi", label: "Lo-Fi & Ambient", subtitle: "Chill study & focus soundscapes", gradient: "from-blue-500/25 to-violet-500/20" },
  { id: "sufi", label: "Sufi & Soundtrack", subtitle: "Spiritual & cinematic scores", gradient: "from-purple-500/25 to-amber-500/20" },
  { id: "oldies", label: "Golden Oldies", subtitle: "Evergreen 50s, 60s & 70s", gradient: "from-stone-500/25 to-amber-500/20" },
];

export interface EraOption {
  id: string;
  label: string;
  paramType: "all" | "decade" | "maxYear";
  value: string;
}

export const ERA_OPTIONS: EraOption[] = [
  { id: "all", label: "All Eras", paramType: "all", value: "" },
  { id: "2020s", label: "2020s New Hits", paramType: "decade", value: "2020" },
  { id: "2010s", label: "2010s Hits", paramType: "decade", value: "2010" },
  { id: "2000s", label: "2000s", paramType: "decade", value: "2000" },
  { id: "1990s", label: "90s Nostalgia", paramType: "decade", value: "1990" },
  { id: "1980s", label: "80s Retro", paramType: "decade", value: "1980" },
  { id: "oldies", label: "Golden Oldies (<1980)", paramType: "maxYear", value: "1979" },
];

export const ALL_GENRES = [
  "pop",
  "bollywood",
  "rock",
  "classic rock",
  "hip-hop",
  "r&b",
  "soul",
  "funk",
  "disco",
  "indie",
  "alternative",
  "electronic",
  "edm",
  "synth-pop",
  "jazz",
  "blues",
  "classical",
  "folk",
  "acoustic",
  "country",
  "metal",
  "punk",
  "reggae",
  "afrobeats",
  "latin",
  "reggaeton",
  "k-pop",
  "j-pop",
  "punjabi",
  "kollywood",
  "tollywood",
  "lofi",
  "ambient",
  "sufi",
  "soundtrack",
  "oldies",
];

export const ALL_MOODS = [
  "happy",
  "romantic",
  "sad",
  "energetic",
  "calm",
  "peaceful",
  "melancholic",
  "nostalgic",
  "fun",
  "confident",
  "motivating",
  "chill",
  "focused",
  "emotional",
  "dramatic",
  "intense",
  "hopeful",
];

export const ALL_LANGUAGES = [
  "English",
  "Hindi",
  "Punjabi",
  "Tamil",
  "Telugu",
  "Korean",
  "Japanese",
  "Spanish",
  "Instrumental",
];
