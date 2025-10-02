/**
 * Liga selectors - NgRx store için selector tanımları
 * 
 * Bu dosya şu işlevleri yerine getirir:
 * - State'den veri çekme
 * - Hesaplanmış değerler
 * - Filtrelenmiş veriler
 * - İstatistiksel hesaplamalar
 * - Performans optimizasyonu
 */

import { createFeatureSelector, createSelector } from '@ngrx/store';
import { LeagueState } from '../../common/models/league-state.model';
import { CHAMPIONSHIP_CALCULATION_START_WEEK } from '../../common/models/league.constants';

export const selectLeagueState = createFeatureSelector<LeagueState>('league');

// Temel selector'lar
/** Takımları seçer */
export const selectTeams = createSelector(
  selectLeagueState,
  (state: LeagueState) => state.teams
);

/** Maçları seçer */
export const selectMatches = createSelector(
  selectLeagueState,
  (state: LeagueState) => state.matches
);

/** Mevcut haftayı seçer */
export const selectCurrentWeek = createSelector(
  selectLeagueState,
  (state: LeagueState) => state.currentWeek
);

/** Takım sıralamasını seçer */
export const selectStandings = createSelector(
  selectLeagueState,
  (state: LeagueState) => state.standings
);

/** Haftalık maçları seçer */
export const selectWeeklyMatches = createSelector(
  selectLeagueState,
  (state: LeagueState) => state.weeklyMatches
);

/** Sezon bitiş durumunu seçer */
export const selectIsSeasonFinished = createSelector(
  selectLeagueState,
  (state: LeagueState) => state.isSeasonFinished
);

/** Şampiyon takımı seçer */
export const selectChampion = createSelector(
  selectLeagueState,
  (state: LeagueState) => state.champion
);

/** Yükleme durumunu seçer */
export const selectLoading = createSelector(
  selectLeagueState,
  (state: LeagueState) => state.loading
);

/** Hata durumunu seçer */
export const selectError = createSelector(
  selectLeagueState,
  (state: LeagueState) => state.error
);

/** Toplam hafta sayısını seçer */
export const selectTotalWeeks = createSelector(
  selectLeagueState,
  (state: LeagueState) => state.totalWeeks
);

// Karmaşık selector'lar
/** Mevcut haftanın maçlarını seçer */
export const selectCurrentWeekMatches = createSelector(
  selectWeeklyMatches,
  selectCurrentWeek,
  (weeklyMatches, currentWeek) => 
    weeklyMatches.find(wm => wm.week === currentWeek)?.matches || []
);

/** Oynanmış maçları seçer */
export const selectPlayedMatches = createSelector(
  selectMatches,
  (matches) => matches.filter(match => match.isPlayed)
);

/** Oynanmamış maçları seçer */
export const selectUpcomingMatches = createSelector(
  selectMatches,
  (matches) => matches.filter(match => !match.isPlayed)
);

/** Tüm maçları döndüren selector (oynanmış + oynanmamış) */
export const selectAllMatches = createSelector(
  selectLeagueState,
  (state: LeagueState) => {
    console.log('🔍 selectAllMatches selector çalışıyor...');
    console.log('📊 state.matches:', state.matches?.length || 0);
    console.log('📅 state.weeklyMatches:', state.weeklyMatches?.length || 0);
    console.log('🎯 currentWeek:', state.currentWeek);
    
    // Eğer state.matches sadece oynanmış maçları içeriyorsa, 
    // weeklyMatches'den tüm maçları al
    if (state.weeklyMatches && state.weeklyMatches.length > 0) {
      const allMatches: any[] = [];
      state.weeklyMatches.forEach(week => {
        if (week.matches) {
          allMatches.push(...week.matches);
        }
      });
      console.log('✅ weeklyMatches\'den alınan maç sayısı:', allMatches.length);
      return allMatches;
    }
    
    // Fallback olarak state.matches'i döndür
    console.log('✅ state.matches\'den döndürülen maç sayısı:', state.matches?.length || 0);
    return state.matches || [];
  }
);

/** Sonraki haftayı oynatabilir mi kontrolü */
export const selectCanPlayNextWeek = createSelector(
  selectCurrentWeek,
  selectTotalWeeks,
  selectIsSeasonFinished,
  (currentWeek, totalWeeks, isFinished) => 
    currentWeek < totalWeeks && !isFinished
);

/** Şampiyonluk ihtimallerini gösterebilir mi kontrolü */
export const selectCanShowChampionshipChances = createSelector(
  selectCurrentWeek,
  (currentWeek) => currentWeek >= CHAMPIONSHIP_CALCULATION_START_WEEK
);

/** Şampiyonluk şansı olmayan takımları seçer */
export const selectTeamsWithoutChampionshipChance = createSelector(
  selectStandings,
  selectCanShowChampionshipChances,
  (standings, canShow) => {
    if (!canShow) return [];
    return standings.filter(teamStat => !teamStat.isChampionshipPossible)
      .map(teamStat => teamStat.team.id);
  }
);

// İstatistik selector'ları
/** Toplam gol sayısını hesaplar */
export const selectTotalGoals = createSelector(
  selectPlayedMatches,
  (matches) => matches.reduce((total, match) => 
    total + (match.homeScore || 0) + (match.awayScore || 0), 0)
);

/** Maç başına ortalama gol sayısını hesaplar */
export const selectAverageGoalsPerMatch = createSelector(
  selectPlayedMatches,
  selectTotalGoals,
  (matches, totalGoals) => matches.length > 0 ? totalGoals / matches.length : 0
);

/** Liga ilerleme durumunu hesaplar */
export const selectLeagueProgress = createSelector(
  selectPlayedMatches,
  selectTotalWeeks,
  (playedMatches, totalWeeks) => {
    // Oynanmış hafta sayısını hesapla
    const playedWeeks = new Set(playedMatches.map(match => match.week)).size;
    return {
      current: playedWeeks,
      total: totalWeeks,
      percentage: totalWeeks > 0 ? (playedWeeks / totalWeeks) * 100 : 0
    };
  }
);

/** Oynanmış hafta sayısını seçer */
export const selectPlayedWeeksCount = createSelector(
  selectPlayedMatches,
  (playedMatches) => new Set(playedMatches.map(match => match.week)).size
);