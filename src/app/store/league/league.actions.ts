/**
 * Liga actions - NgRx store için action tanımları
 * 
 * Bu dosya şu action'ları içerir:
 * - Liga başlatma işlemleri
 * - Maç oynatma işlemleri
 * - Sıralama hesaplama
 * - Hata yönetimi
 * - Loading durumları
 */

import { createAction, props } from '@ngrx/store';
import { Team } from '../../common/models/team.model';
import { Match, MatchEdit } from '../../common/models/match.model';

// Liga başlatma action'ları
/** Liga başlatma action'ı */
export const initializeLeague = createAction('[League] Initialize League');
/** Liga başlatma başarılı action'ı */
export const initializeLeagueSuccess = createAction(
  '[League] Initialize League Success',
  props<{ teams: Team[]; matches: Match[] }>()
);
/** Liga başlatma hata action'ı */
export const initializeLeagueFailure = createAction(
  '[League] Initialize League Failure',
  props<{ error: string }>()
);

// Sonraki hafta action'ları
/** Sonraki haftayı oynat action'ı */
export const playNextWeek = createAction('[League] Play Next Week');
/** Sonraki hafta oynatma başarılı action'ı */
export const playNextWeekSuccess = createAction(
  '[League] Play Next Week Success',
  props<{ matches: Match[]; currentWeek: number }>()
);

// Tüm sezonu oynat action'ları
/** Tüm sezonu oynat action'ı */
export const playAllSeason = createAction('[League] Play All Season');
/** Tüm sezonu oynatma başarılı action'ı */
export const playAllSeasonSuccess = createAction(
  '[League] Play All Season Success',
  props<{ allMatches: Match[]; finalWeek: number }>()
);

// Maç sonucu düzenleme action'ları
/** Maç sonucu düzenle action'ı */
export const editMatchResult = createAction(
  '[League] Edit Match Result',
  props<{ matchEdit: MatchEdit }>()
);
/** Maç sonucu düzenleme başarılı action'ı */
export const editMatchResultSuccess = createAction(
  '[League] Edit Match Result Success',
  props<{ updatedMatch: Match }>()
);

// Sıralama hesaplama action'ları
/** Sıralama hesapla action'ı */
export const calculateStandings = createAction('[League] Calculate Standings');
/** Sıralama hesaplama başarılı action'ı */
export const calculateStandingsSuccess = createAction(
  '[League] Calculate Standings Success'
);

// Liga sıfırlama action'ı
/** Ligayı sıfırla action'ı */
export const resetLeague = createAction('[League] Reset League');

// Yükleme durumu action'ları
/** Yükleme durumunu ayarla action'ı */
export const setLoading = createAction(
  '[League] Set Loading',
  props<{ loading: boolean }>()
);

// Hata yönetimi action'ları
/** Hata ayarla action'ı */
export const setError = createAction(
  '[League] Set Error',
  props<{ error: string | null }>()
);
/** Hatayı temizle action'ı */
export const clearError = createAction('[League] Clear Error');