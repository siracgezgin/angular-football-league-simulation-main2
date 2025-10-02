/**
 * Takım modeli - Futbol takımının temel bilgilerini ve istatistiklerini içerir
 */
export interface Team {
  /** Takımın benzersiz kimlik numarası */
  id: number;
  /** Takım adı */
  name: string;
  /** Oynanan maç sayısı */
  played: number;
  /** Kazanılan maç sayısı */
  won: number;
  /** Berabere biten maç sayısı */
  drawn: number;
  /** Kaybedilen maç sayısı */
  lost: number;
  /** Atılan gol sayısı */
  goalsFor: number;
  /** Yenilen gol sayısı */
  goalsAgainst: number;
  /** Gol farkı (atılan - yenilen) */
  goalDifference: number;
  /** Toplam puan (galibiyet: 3, beraberlik: 1) */
  points: number;
  /** Takım gücü (1-5 arası değer, simülasyonda kullanılır) */
  strength: number;
}

/**
 * Takım istatistikleri - Takım bilgileri ve sıralama pozisyonu
 */
export interface TeamStats {
  /** Takım bilgileri */
  team: Team;
  /** Lig sıralamasındaki pozisyonu */
  position: number;
  /** Şampiyonluk ihtimali yüzdesi (opsiyonel) */
  championshipChance?: number;
  /** Şampiyonluk şansının olup olmadığı */
  isChampionshipPossible?: boolean;
}