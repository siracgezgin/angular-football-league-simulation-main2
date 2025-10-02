import { Team, TeamStats } from './team.model';
import { Match, WeekMatches } from './match.model';

/**
 * Liga durumu - Uygulamanın ana state'ini tanımlar
 */
export interface LeagueState {
  /** Tüm takımların listesi */
  teams: Team[];
  /** Tüm maçların listesi */
  matches: Match[];
  /** Mevcut hafta numarası */
  currentWeek: number;
  /** Toplam hafta sayısı */
  totalWeeks: number;
  /** Takım sıralaması (puan tablosu) */
  standings: TeamStats[];
  /** Haftalara göre gruplandırılmış maçlar */
  weeklyMatches: WeekMatches[];
  /** Sezonun tamamlanıp tamamlanmadığı */
  isSeasonFinished: boolean;
  /** Şampiyon takım (sezon bitince belirlenir) */
  champion: Team | null;
  /** Yükleme durumu */
  loading: boolean;
  /** Hata mesajı */
  error: string | null;
}

/**
 * Başlangıç liga durumu - Uygulama ilk açıldığında kullanılan varsayılan değerler
 */
export const initialLeagueState: LeagueState = {
  teams: [],
  matches: [],
  currentWeek: 1, // İlk hafta
  totalWeeks: 6, // 4 takımda herkesin herkesle 1'er maç için 6 hafta gerekiyor
  standings: [],
  weeklyMatches: [],
  isSeasonFinished: false,
  champion: null,
  loading: false,
  error: null
};