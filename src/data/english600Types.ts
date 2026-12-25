export interface EnglishPicWord {
  id: string;
  en: string;
  uk: string;
  ru: string;
  transcription: string;
  emoji: string;
  colorHex?: string;
}

export interface EnglishPicTopic {
  id: string;
  titleUk: string;
  titleRu: string;
  titleEn: string;
  emoji: string;
  accentBg: string;
  accentBorder: string;
  accentText: string;
  words: EnglishPicWord[];
}
