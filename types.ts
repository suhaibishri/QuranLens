
export enum Language {
  AR = 'AR',
  EN = 'EN',
  BOTH = 'BOTH'
}

export interface VerseDetails {
  id: string;
  arabicText: string;
  surahNameAr: string;
  surahNameEn: string;
  ayahNumber: number | string;
  pageNumber: number;
  juzNumber: number;
  hizbNumber?: number;
  rubNumber?: number;
  tafsirAr: string;
  explanationEn: string;
  translationEn: string;
  timestamp: number;
}

export interface HistoryItem extends VerseDetails {}

export interface AppState {
  isAnalyzing: boolean;
  currentVerse: VerseDetails | null;
  history: HistoryItem[];
  bookmarks: string[]; // IDs of bookmarked verses
  language: Language;
  isDarkMode: boolean;
  fontSize: number;
}
