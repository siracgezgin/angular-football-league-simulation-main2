/**
 * Maç modeli - Futbol maçının tüm bilgilerini içerir
 */
export interface Match {
  /** Maçın benzersiz kimlik numarası */
  id: number;
  /** Hafta numarası (1-6 arası) */
  week: number;
  /** Ev sahibi takım bilgileri */
  homeTeam: {
    /** Ev sahibi takım ID'si */
    id: number;
    /** Ev sahibi takım adı */
    name: string;
  };
  /** Deplasman takım bilgileri */
  awayTeam: {
    /** Deplasman takım ID'si */
    id: number;
    /** Deplasman takım adı */
    name: string;
  };
  /** Ev sahibi takımın gol sayısı (null ise henüz oynanmamış) */
  homeScore: number | null;
  /** Deplasman takımın gol sayısı (null ise henüz oynanmamış) */
  awayScore: number | null;
  /** Maçın oynanıp oynanmadığı */
  isPlayed: boolean;
  /** Maç sonucu (opsiyonel) */
  result?: MatchResult;
}

/**
 * Maç sonucu enum'u - Olası maç sonuçları
 */
export enum MatchResult {
  /** Ev sahibi takım kazandı */
  HOME_WIN = 'HOME_WIN',
  /** Deplasman takım kazandı */
  AWAY_WIN = 'AWAY_WIN',
  /** Maç berabere bitti */
  DRAW = 'DRAW'
}

/**
 * Haftalık maçlar - Belirli bir haftadaki tüm maçları gruplar
 */
export interface WeekMatches {
  /** Hafta numarası */
  week: number;
  /** O haftadaki maçların listesi */
  matches: Match[];
}

/**
 * Maç düzenleme - Maç sonucunu değiştirmek için kullanılır
 */
export interface MatchEdit {
  /** Düzenlenecek maçın ID'si */
  matchId: number;
  /** Yeni ev sahibi takım gol sayısı */
  homeScore: number;
  /** Yeni deplasman takım gol sayısı */
  awayScore: number;
}