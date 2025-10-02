/**
 * Liga sabitleri - Uygulama genelinde kullanılan sabit değerler
 */

/**
 * Puan sistemi sabitleri
 */
export const LEAGUE_CONSTANTS = {
  /** Puan sistemi - Galibiyet, beraberlik, mağlubiyet puanları */
  POINTS: {
    WIN: 3,  // Galibiyet puanı
    DRAW: 1, // Beraberlik puanı
    LOSS: 0  // Mağlubiyet puanı
  },
  /** Toplam takım sayısı */
  TEAM_COUNT: 4,
  /** Toplam hafta sayısı - 4 takım için: 3 hafta ilk devre + 3 hafta ikinci devre */
  TOTAL_WEEKS: 6,
  /** Takım isimleri listesi */
  TEAM_NAMES: [
    'Galatasaray',
    'Fenerbahçe', 
    'Beşiktaş',
    'Trabzonspor'
  ],
  /** Takım gücü aralığı */
  TEAM_STRENGTH: {
    MIN: 1,     // Minimum takım gücü
    MAX: 5,     // Maksimum takım gücü
    DEFAULT: 3  // Varsayılan takım gücü
  }
};

/**
 * Şampiyonluk hesaplamasının başlayacağı hafta
 * Bu haftadan sonra şampiyonluk ihtimalleri hesaplanır
 */
export const CHAMPIONSHIP_CALCULATION_START_WEEK = 4;