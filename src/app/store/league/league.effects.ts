/**
 * Liga effects - NgRx store için side effect'ler
 * 
 * Bu dosya şu işlevleri yerine getirir:
 * - Action'ları dinler ve async işlemler yapar
 * - Service çağrıları
 * - Hata yönetimi
 * - Loading durumu yönetimi
 * - Otomatik hata temizleme
 */

import { Injectable } from '@angular/core';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { Store } from '@ngrx/store';
import { of, timer } from 'rxjs';
import { 
  map, 
  mergeMap, 
  withLatestFrom, 
  delay,
  tap,
  ignoreElements,
  switchMap,
  catchError
} from 'rxjs/operators';

// Services - Use existing league-simulation.service
import { LeagueSimulationService } from '../../common/services/league-simulation.service';

// Actions
import * as LeagueActions from './league.actions';

// Selectors
import { 
  selectCurrentWeek, 
  selectMatches, 
  selectTeams,
  selectIsSeasonFinished,
  selectLeagueState,
  selectAllMatches
} from './league.selectors';

@Injectable()
export class LeagueEffects {

  constructor(
    private actions$: Actions,
    private leagueService: LeagueSimulationService,
    private store: Store
  ) {}

  /**
   * Liga başlatma efekti
   */
  initializeLeague$ = createEffect(() =>
    this.actions$.pipe(
      ofType(LeagueActions.initializeLeague),
      mergeMap(() => {
        // Use the existing service methods which return Observables
        return this.leagueService.initializeTeams().pipe(
          mergeMap(teams => {
            // Generate fixtures using the teams
            return this.leagueService.generateFixture(teams).pipe(
              map(matches => 
                LeagueActions.initializeLeagueSuccess({
                  teams,
                  matches
                })
              ),
              catchError(error => {
                console.error('Generate fixture error:', error);
                return of(
                  LeagueActions.setError({ 
                    error: 'Maç programı oluşturulurken hata oluştu' 
                  })
                );
              })
            );
          }),
          catchError(error => {
            console.error('Initialize teams error:', error);
            return of(
              LeagueActions.setError({ 
                error: 'Liga başlatılırken hata oluştu' 
              })
            );
          })
        );
      })
    )
  );

  /**
   * Sonraki hafta oynama efekti
   */
  playNextWeek$ = createEffect(() =>
    this.actions$.pipe(
      ofType(LeagueActions.playNextWeek),
      withLatestFrom(
        this.store.select(selectCurrentWeek),
        this.store.select(selectAllMatches),
        this.store.select(selectIsSeasonFinished)
      ),
      mergeMap(([action, currentWeek, matches, isSeasonFinished]) => {
        try {
          // Eğer sezon bitmişse, hata döndür
          if (isSeasonFinished) {
            return of(
              LeagueActions.setError({ 
                error: 'Sezon tamamlandı, yeni hafta oynatılamaz' 
              })
            );
          }

          // Bu haftanın maçlarını bul
          console.log(`🔍 Effect'te hafta ${currentWeek} maçları aranıyor...`);
          console.log(`📊 Toplam maç sayısı:`, matches.length);
          console.log(`📅 Mevcut haftalar:`, [...new Set(matches.map(m => m.week))].sort((a, b) => a - b));
          
          const thisWeekMatches = matches.filter(m => m.week === currentWeek);
          console.log(`✅ Hafta ${currentWeek} için bulunan maç sayısı:`, thisWeekMatches.length);
          
          if (thisWeekMatches.length === 0) {
            console.log(`❌ Hafta ${currentWeek} için maç bulunamadı!`);
            return of(
              LeagueActions.setError({ 
                error: `${currentWeek}. hafta maçları bulunamadı` 
              })
            );
          }

          // Use the existing service method for playing week matches
          return this.leagueService.playWeekMatches(matches, currentWeek).pipe(
            map(updatedMatches => 
              LeagueActions.playNextWeekSuccess({
                matches: updatedMatches,  // TÜM FİKSTÜRÜ GÖNDER (12 maç)
                currentWeek: currentWeek + 1  // Bir sonraki haftaya geç
              })
            ),
            catchError(error => {
              console.error('Play next week error:', error);
              return of(
                LeagueActions.setError({ 
                  error: 'Hafta oynatılırken hata oluştu' 
                })
              );
            })
          );

        } catch (error) {
          console.error('Play next week error:', error);
          return of(
            LeagueActions.setError({ 
              error: 'Hafta oynatılırken hata oluştu' 
            })
          );
        }
      })
    )
  );

  /**
   * Tüm sezonu oynama efekti - Kalan tüm maçları simüle eder
   */
  playAllSeason$ = createEffect(() =>
    this.actions$.pipe(
      ofType(LeagueActions.playAllSeason),
      withLatestFrom(
        this.store.select(selectCurrentWeek),
        this.store.select(selectAllMatches),
        this.store.select(selectIsSeasonFinished)
      ),
      mergeMap(([action, currentWeek, matches, isSeasonFinished]) => {
        try {
          if (isSeasonFinished) {
            return of(
              LeagueActions.setError({ 
                error: 'Sezon zaten tamamlandı' 
              })
            );
          }

          // Oynanmamış tüm maçları bul
          const unplayedMatches = matches.filter(m => !m.isPlayed);
          
          if (unplayedMatches.length === 0) {
            return of(
              LeagueActions.setError({ 
                error: 'Oynanmamış maç bulunamadı' 
              })
            );
          }

          // Mevcut service metodunu kullan (tüm kalan sezonu oynat)
          return this.leagueService.playAllRemainingSeason(matches, currentWeek).pipe(
            map(updatedMatches => {
              // TÜM FİKSTÜRÜ KORU! Sadece oynanmış maçları güncelle
              const allMatches = matches.map(match => {
                const updatedMatch = updatedMatches.find(m => m.id === match.id);
                return updatedMatch || match;
              });
              
              // Final haftasını hesapla
              const finalWeek = Math.max(...allMatches.map(m => m.week));

              return LeagueActions.playAllSeasonSuccess({
                allMatches: allMatches,  // TÜM FİKSTÜR (12 maç)
                finalWeek: finalWeek
              });
            }),
            catchError(error => {
              console.error('Play all season error:', error);
              return of(
                LeagueActions.setError({ 
                  error: 'Sezon oynatılırken hata oluştu' 
                })
              );
            })
          );

        } catch (error) {
          console.error('Play all season error:', error);
          return of(
            LeagueActions.setError({ 
              error: 'Sezon oynatılırken hata oluştu' 
            })
          );
        }
      })
    )
  );

  /**
   * Liga sıfırlama efekti - Tüm verileri temizler ve yeni liga başlatır
   */
  resetLeague$ = createEffect(() =>
    this.actions$.pipe(
      ofType(LeagueActions.resetLeague),
      mergeMap(() => {
        try {
          // 500ms gecikme ile yeni liga başlat
          return timer(500).pipe(
            switchMap(() => of(LeagueActions.initializeLeague()))
          );
        } catch (error) {
          console.error('Reset league error:', error);
          return of(
            LeagueActions.setError({ 
              error: 'Liga sıfırlanırken hata oluştu' 
            })
          );
        }
      })
    )
  );

  /**
   * Loading durumunu ayarlama efekti - Belirli action'larda loading'i true yapar
   */
  setLoading$ = createEffect(() =>
    this.actions$.pipe(
      ofType(
        LeagueActions.playNextWeek,
        LeagueActions.playAllSeason,
        LeagueActions.resetLeague
      ),
      map(() => LeagueActions.setLoading({ loading: true }))
    )
  );

  /**
   * Otomatik hata temizleme efekti - 5 saniye sonra hataları temizler
   */
  autoClearError$ = createEffect(() =>
    this.actions$.pipe(
      ofType(LeagueActions.setError),
      switchMap(() =>
        timer(5000).pipe(
          map(() => LeagueActions.clearError())
        )
      )
    )
  );

  /**
   * Başarılı action'larda loading'i false yapar
   */
  clearLoadingOnSuccess$ = createEffect(() =>
    this.actions$.pipe(
      ofType(
        LeagueActions.initializeLeagueSuccess,
        LeagueActions.playNextWeekSuccess,
        LeagueActions.playAllSeasonSuccess
      ),
      map(() => LeagueActions.setLoading({ loading: false }))
    )
  );

  /**
   * Hata durumlarında loading'i false yapar
   */
  clearLoadingOnError$ = createEffect(() =>
    this.actions$.pipe(
      ofType(LeagueActions.setError),
      map(() => LeagueActions.setLoading({ loading: false }))
    )
  );

  /**
   * Sıralama hesaplama efekti - Her başarılı hafta sonrasında çalışır
   */
  calculateStandings$ = createEffect(() =>
    this.actions$.pipe(
      ofType(
        LeagueActions.playNextWeekSuccess,
        LeagueActions.playAllSeasonSuccess
      ),
      map(() => LeagueActions.calculateStandings())
    )
  );
}