/**
 * Liga dashboard komponenti - Ana lig yönetim paneli
 * 
 * Bu komponent şu işlevleri yerine getirir:
 * - Liga durumunu görüntüleme
 * - Maç oynatma kontrolleri
 * - Takım sıralaması gösterimi
 * - Maç sonuçları görüntüleme
 * - Şampiyonluk kutlaması
 */

import { Component, OnInit, OnDestroy, ChangeDetectionStrategy } from '@angular/core';
import { Store } from '@ngrx/store';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { CommonModule } from '@angular/common';

// PrimeNG Modules
import { CardModule } from 'primeng/card';
import { ButtonModule } from 'primeng/button';
import { ProgressBarModule } from 'primeng/progressbar';
import { RippleModule } from 'primeng/ripple';

// Standalone Components
import { StandingsTableComponent } from '../standings-table/standings-table.component';
import { MatchResultsComponent } from '../match-results/match-results.component';

// Models
import { TeamStats } from '../../common/models/team.model';
import { WeekMatches } from '../../common/models/match.model';

// Store
import {
  selectStandings,
  selectWeeklyMatches,
  selectCurrentWeek,
  selectIsSeasonFinished,
  selectChampion,
  selectLoading,
  selectError
} from '../../store/league/league.selectors';

import {
  playNextWeek,
  playAllSeason,
  resetLeague,
  clearError,
  editMatchResult
} from '../../store/league/league.actions';

@Component({
  selector: 'app-league-dashboard',
  templateUrl: './league-dashboard.component.html',
  styleUrls: ['./league-dashboard.component.scss'],
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, CardModule, ButtonModule, ProgressBarModule, RippleModule, StandingsTableComponent, MatchResultsComponent]
})
export class LeagueDashboardComponent implements OnInit, OnDestroy {
  /** Component destroy subject - memory leak önleme için */
  private destroy$ = new Subject<void>();

  /** Template'de kullanılmak üzere Math objesi */
  Math = Math;

  // Store'dan gelen observable'lar
  /** Takım sıralaması observable'ı */
  standings$ = this.store.select(selectStandings);
  /** Haftalık maçlar observable'ı */
  weeklyMatches$ = this.store.select(selectWeeklyMatches);
  /** Mevcut hafta observable'ı */
  currentWeek$ = this.store.select(selectCurrentWeek);
  /** Sezon bitiş durumu observable'ı */
  isSeasonFinished$ = this.store.select(selectIsSeasonFinished);
  /** Şampiyon takım observable'ı */
  champion$ = this.store.select(selectChampion);
  /** Yükleme durumu observable'ı */
  loading$ = this.store.select(selectLoading);
  /** Hata durumu observable'ı */
  error$ = this.store.select(selectError);

  // Component özellikleri
  /** Mevcut takım sıralaması */
  currentStandings: TeamStats[] = [];
  /** Mevcut haftalık maçlar */
  currentWeekMatches: WeekMatches[] = [];
  /** Mevcut hafta numarası */
  currentWeek = 0;
  /** Maç sonuçları için seçili hafta */
  selectedWeekForMatches = 1;
  /** Şampiyonluk duyurusu gösterim durumu */
  showChampionAnnouncement = false;
  /** Mevcut zaman (gerçek zamanlı saat) */
  currentTime = '';
  /** Zaman güncelleme interval'ı */
  private timeInterval: any;

  constructor(private store: Store) {}

  /**
   * Component başlatma - Observable'lara subscribe olur ve gerçek zamanlı saat başlatır
   */
  ngOnInit() {
    // Takım sıralamasına subscribe ol (yerel işlemler için)
    this.standings$.pipe(takeUntil(this.destroy$)).subscribe(standings => {
      this.currentStandings = standings;
    });

    // Haftalık maçlara subscribe ol
    this.weeklyMatches$.pipe(takeUntil(this.destroy$)).subscribe(weeklyMatches => {
      this.currentWeekMatches = weeklyMatches;
    });

    // Mevcut haftaya subscribe ol
    this.currentWeek$.pipe(takeUntil(this.destroy$)).subscribe(week => {
      this.currentWeek = week;
    });

    // Hataları otomatik temizle (gösterimden sonra)
    this.error$.pipe(takeUntil(this.destroy$)).subscribe(error => {
      if (error) {
        console.error('League Error:', error);
        // Hata 5 saniye sonra effect tarafından otomatik temizlenir
      }
    });

    // Gerçek zamanlı saati başlat
    this.updateCurrentTime();
    this.timeInterval = setInterval(() => {
      this.updateCurrentTime();
    }, 1000); // Her saniye güncelle
  }

  /**
   * Component yok etme - Memory leak önleme ve interval temizleme
   */
  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
    
    // Zaman interval'ını temizle
    if (this.timeInterval) {
      clearInterval(this.timeInterval);
    }
  }

  /**
   * Sonraki haftayı oynat - Store'a action gönderir
   */
  playNextWeek() {
    const nextWeek = this.getNextWeekToPlay();
    this.store.dispatch(playNextWeek());
    
    // Maç sonuçları sekmesini o haftaya geçir
    this.selectedWeekForMatches = nextWeek;
    this.updateCurrentTime(); // Güncelleme zamanını güncelle
  }

  /**
   * Tüm sezonu oynat - Kalan tüm maçları simüle eder
   */
  playAllSeason() {
    this.store.dispatch(playAllSeason());
    this.selectedWeekForMatches = 6;
    this.updateCurrentTime(); // Güncelleme zamanını güncelle
  }

  /**
   * Ligayı sıfırla - Tüm verileri başlangıç durumuna getirir
   */
  resetLeague() {
    this.store.dispatch(resetLeague());
    this.selectedWeekForMatches = 1;
    this.updateCurrentTime(); // Güncelleme zamanını güncelle
  }

  /**
   * Hataları temizle - Store'dan hata durumunu kaldırır
   */
  clearError() {
    this.store.dispatch(clearError());
  }


  /**
   * Seçili hafta kontrolü - Belirtilen haftanın seçili olup olmadığını kontrol eder
   * 
   * @param week - Kontrol edilecek hafta numarası
   * @returns Hafta seçili mi
   */
  isWeekSelected(week: number): boolean {
    return this.selectedWeekForMatches === week;
  }



  /**
   * Takım kartı tıklama işleyicisi - Gelecekte takım detayları için kullanılabilir
   * 
   * @param teamStats - Tıklanan takım istatistikleri
   */
  onTeamClick(teamStats: TeamStats) {
    console.log('Clicked team:', teamStats.team.name);
    // Gelecekte takım detay modalı açılabilir
  }

  /**
   * Belirli haftanın maçlarını göster - Maç sonuçları sekmesini günceller
   * 
   * @param week - Gösterilecek hafta numarası
   */
  selectWeek(week: number) {
    this.selectedWeekForMatches = week;
  }

  /**
   * Hafta sekmesi tıklama işleyicisi - Hafta seçimini tetikler
   * 
   * @param week - Tıklanan hafta numarası
   */
  onWeekTabClick(week: number) {
    this.selectWeek(week);
  }

  /**
   * Maç sonucu düzenleme - Manuel maç sonucu güncelleme
   * 
   * @param event - Maç düzenleme eventi (maç ID ve skorlar)
   */
  onMatchEdit(event: { matchId: number; homeScore: number; awayScore: number }): void {
    const matchEdit = {
      matchId: event.matchId,
      homeScore: event.homeScore,
      awayScore: event.awayScore
    };
    
    this.store.dispatch(editMatchResult({ matchEdit }));
  }



  /**
   * Toplam maç sayısını hesaplar - 4 takım çift devreli lig sistemi
   * 
   * @returns Toplam maç sayısı (12)
   */
  getTotalMatches(): number {
    // 4 takım, çift devreli lig = 4C2 * 2 = 6 * 2 = 12 maç toplam
    return 12;
  }

  /**
   * Oynanmış maç sayısını hesaplar - Tüm haftalardaki oynanmış maçları sayar
   * 
   * @returns Oynanmış maç sayısı
   */
  getPlayedMatches(): number {
    // Gerçek oynanmış maç sayısını hesapla
    if (this.currentWeekMatches.length === 0) {
      return 0;
    }
    
    let playedMatches = 0;
    this.currentWeekMatches.forEach(weekMatch => {
      weekMatch.matches.forEach(match => {
        if (match.isPlayed && match.homeScore !== null && match.awayScore !== null) {
          playedMatches++;
        }
      });
    });
    
    return playedMatches;
  }


  /**
   * Mevcut zamanı döndürür - Template'de kullanım için
   * 
   * @returns Formatlanmış mevcut zaman
   */
  getCurrentTime(): string {
    return this.currentTime;
  }

  /**
   * Mevcut zamanı günceller - Türkçe format ile
   */
  private updateCurrentTime(): void {
    this.currentTime = new Date().toLocaleString('tr-TR', { 
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit', 
      minute: '2-digit',
      second: '2-digit'
    });
  }

  /**
   * Sezonun bitip bitmediğini kontrol eder
   * 
   * @returns Sezon bitti mi
   */
  isSeasonFinished(): boolean {
    // Sezon tüm maçlar oynanınca biter
    const playedMatches = this.getPlayedMatches();
    const totalMatches = this.getTotalMatches();
    return playedMatches >= totalMatches;
  }

  getSeasonStatus(): string {
    const playedMatches = this.getPlayedMatches();
    
    if (this.isSeasonFinished()) {
      return 'Sezon Tamamlandı';
    } else if (playedMatches === 0) {
      return 'Lig Pasif';
    } else {
      return 'Lig Aktif';
    }
  }

  getLeagueControlStatus(): string {
    const playedMatches = this.getPlayedMatches();
    
    if (this.isSeasonFinished()) {
      return 'Sezon Tamamlandı';
    } else if (playedMatches === 0) {
      return 'Pasif';
    } else {
      return 'Aktif';
    }
  }

  getNextWeekToPlay(): number {
    const currentWeek = this.currentWeek || 1;
    const playedMatches = this.getPlayedMatches();
    const totalMatches = this.getTotalMatches();
    
    // Eğer hiç maç oynanmamışsa, 1. hafta
    if (playedMatches === 0) {
      return 1;
    }
    
    // Eğer tüm maçlar oynanmışsa, sezon bitti
    if (playedMatches >= totalMatches) {
      return 6; // Son hafta
    }
    
    // Sıradaki haftayı döndür (maksimum 6)
    return Math.min(currentWeek, 6);
  }

  getNextWeekButtonText(): string {
    const playedMatches = this.getPlayedMatches();
    const currentWeek = this.currentWeek || 1;
    const totalMatches = this.getTotalMatches();
    
    // Eğer hiç maç oynanmamışsa
    if (playedMatches === 0) {
      return '1. Hafta Ligi Başlat';
    }
    
    // Eğer tüm maçlar oynanmışsa
    if (playedMatches >= totalMatches) {
      return 'Şampiyonu Gör';
    }
    
    // Sıradaki haftayı hesapla
    const nextWeek = currentWeek;
    return `${nextWeek}. Hafta Maçları`;
  }

  playSpecificWeek(week: number): void {
    // Belirli haftayı oynat
    this.store.dispatch(playNextWeek());
    
    // Maç sonuçları sekmesini o haftaya geçir
    this.selectedWeekForMatches = week;
    this.updateCurrentTime(); // Güncelleme zamanını güncelle
  }

  showChampion(): void {
    // Tüm sezonu oynat ve şampiyonu hesapla
    this.store.dispatch(playAllSeason());
    
    // Maç sonuçları sekmesini son haftaya geçir
    this.selectedWeekForMatches = 6;
    
    // Şampiyon announcement'ı göster
    this.showChampionAnnouncement = true;
    
    // Güncelleme zamanını güncelle
    this.updateCurrentTime();
    
    // Şampiyon bölümüne scroll yap
    setTimeout(() => {
      const championElement = document.querySelector('.champion-announcement');
      if (championElement) {
        championElement.scrollIntoView({ behavior: 'smooth' });
      }
    }, 100);
  }

  // Team-specific styling methods
  getChampionTeamClass(champion: any): string {
    if (!champion) return '';
    return `champion-${champion.name.toLowerCase().replace('ç', 'c').replace('ş', 's').replace('ı', 'i').replace('ğ', 'g').replace('ü', 'u').replace('ö', 'o')}`;
  }

  getStadiumClass(teamName: string): string {
    const team = teamName.toLowerCase().replace('ç', 'c').replace('ş', 's').replace('ı', 'i').replace('ğ', 'g').replace('ü', 'u').replace('ö', 'o');
    return `stadium-${team}`;
  }

  getLightsClass(teamName: string): string {
    const team = teamName.toLowerCase().replace('ç', 'c').replace('ş', 's').replace('ı', 'i').replace('ğ', 'g').replace('ü', 'u').replace('ö', 'o');
    return `lights-${team}`;
  }

  getCrowdClass(teamName: string): string {
    const team = teamName.toLowerCase().replace('ç', 'c').replace('ş', 's').replace('ı', 'i').replace('ğ', 'g').replace('ü', 'u').replace('ö', 'o');
    return `crowd-${team}`;
  }

  getPatternClass(teamName: string): string {
    const team = teamName.toLowerCase().replace('ç', 'c').replace('ş', 's').replace('ı', 'i').replace('ğ', 'g').replace('ü', 'u').replace('ö', 'o');
    return `pattern-${team}`;
  }

  getCardClass(teamName: string): string {
    const team = teamName.toLowerCase().replace('ç', 'c').replace('ş', 's').replace('ı', 'i').replace('ğ', 'g').replace('ü', 'u').replace('ö', 'o');
    return `card-${team}`;
  }

  getTrophyGlowClass(teamName: string): string {
    const team = teamName.toLowerCase().replace('ç', 'c').replace('ş', 's').replace('ı', 'i').replace('ğ', 'g').replace('ü', 'u').replace('ö', 'o');
    return `trophy-glow-${team}`;
  }

  getTrophyClass(teamName: string): string {
    const team = teamName.toLowerCase().replace('ç', 'c').replace('ş', 's').replace('ı', 'i').replace('ğ', 'g').replace('ü', 'u').replace('ö', 'o');
    return `trophy-${team}`;
  }

  getSparkleClass(teamName: string): string {
    const team = teamName.toLowerCase().replace('ç', 'c').replace('ş', 's').replace('ı', 'i').replace('ğ', 'g').replace('ü', 'u').replace('ö', 'o');
    return `sparkle-${team}`;
  }

  getBadgeClass(teamName: string): string {
    const team = teamName.toLowerCase().replace('ç', 'c').replace('ş', 's').replace('ı', 'i').replace('ğ', 'g').replace('ü', 'u').replace('ö', 'o');
    return `badge-${team}`;
  }

  getNameClass(teamName: string): string {
    const team = teamName.toLowerCase().replace('ç', 'c').replace('ş', 's').replace('ı', 'i').replace('ğ', 'g').replace('ü', 'u').replace('ö', 'o');
    return `name-${team}`;
  }

  getSubtitleClass(teamName: string): string {
    const team = teamName.toLowerCase().replace('ç', 'c').replace('ş', 's').replace('ı', 'i').replace('ğ', 'g').replace('ü', 'u').replace('ö', 'o');
    return `subtitle-${team}`;
  }

  getStatsClass(teamName: string): string {
    const team = teamName.toLowerCase().replace('ç', 'c').replace('ş', 's').replace('ı', 'i').replace('ğ', 'g').replace('ü', 'u').replace('ö', 'o');
    return `stats-${team}`;
  }

  getStatNumberClass(teamName: string): string {
    const team = teamName.toLowerCase().replace('ç', 'c').replace('ş', 's').replace('ı', 'i').replace('ğ', 'g').replace('ü', 'u').replace('ö', 'o');
    return `stat-number-${team}`;
  }

  getStatLabelClass(teamName: string): string {
    const team = teamName.toLowerCase().replace('ç', 'c').replace('ş', 's').replace('ı', 'i').replace('ğ', 'g').replace('ü', 'u').replace('ö', 'o');
    return `stat-label-${team}`;
  }

  getDividerClass(teamName: string): string {
    const team = teamName.toLowerCase().replace('ç', 'c').replace('ş', 's').replace('ı', 'i').replace('ğ', 'g').replace('ü', 'u').replace('ö', 'o');
    return `divider-${team}`;
  }

  getVictoryTextClass(teamName: string): string {
    const team = teamName.toLowerCase().replace('ç', 'c').replace('ş', 's').replace('ı', 'i').replace('ğ', 'g').replace('ü', 'u').replace('ö', 'o');
    return `victory-text-${team}`;
  }

  getVictorySubtextClass(teamName: string): string {
    const team = teamName.toLowerCase().replace('ç', 'c').replace('ş', 's').replace('ı', 'i').replace('ğ', 'g').replace('ü', 'u').replace('ö', 'o');
    return `victory-subtext-${team}`;
  }

  getFireworkClass(teamName: string): string {
    const team = teamName.toLowerCase().replace('ç', 'c').replace('ş', 's').replace('ı', 'i').replace('ğ', 'g').replace('ü', 'u').replace('ö', 'o');
    return `firework-${team}`;
  }

  getConfettiClass(teamName: string, variant: number): string {
    const team = teamName.toLowerCase().replace('ç', 'c').replace('ş', 's').replace('ı', 'i').replace('ğ', 'g').replace('ü', 'u').replace('ö', 'o');
    return `confetti-${team}-${variant}`;
  }


  // New professional styling methods
  getArchitectureClass(teamName: string): string {
    const team = teamName.toLowerCase().replace('ç', 'c').replace('ş', 's').replace('ı', 'i').replace('ğ', 'g').replace('ü', 'u').replace('ö', 'o');
    return `architecture-${team}`;
  }

  getSpotlightClass(teamName: string): string {
    const team = teamName.toLowerCase().replace('ç', 'c').replace('ş', 's').replace('ı', 'i').replace('ğ', 'g').replace('ü', 'u').replace('ö', 'o');
    return `spotlight-${team}`;
  }

  getPedestalClass(teamName: string): string {
    const team = teamName.toLowerCase().replace('ç', 'c').replace('ş', 's').replace('ı', 'i').replace('ğ', 'g').replace('ü', 'u').replace('ö', 'o');
    return `pedestal-${team}`;
  }

  getAuraClass(teamName: string): string {
    const team = teamName.toLowerCase().replace('ç', 'c').replace('ş', 's').replace('ı', 'i').replace('ğ', 'g').replace('ü', 'u').replace('ö', 'o');
    return `aura-${team}`;
  }

  getChampionIcon(teamName: string): string {
    switch (teamName) {
      case 'Galatasaray': return '🦁';
      case 'Fenerbahçe': return '🦅';
      case 'Beşiktaş': return '🦅';
      case 'Trabzonspor': return '⚓';
      default: return '🏆';
    }
  }

  getChampionSubtitle(teamName: string): string {
    switch (teamName) {
      case 'Galatasaray': return 'ASLAN GÜCÜYLE TAHTA OTURDU';
      case 'Fenerbahçe': return 'KARTAL KANATLARIYLA UÇTU';
      case 'Beşiktaş': return 'KARA KARTAL GÜCÜYLE DOMİNE ETTİ';
      case 'Trabzonspor': return 'KARADENİZ FIRTINASI GİBİ KAZANDI';
      default: return 'ŞAMPİYONLUĞA ULAŞTI';
    }
  }

  getStadiumLightsClass(teamName: string): string {
    const team = teamName.toLowerCase().replace('ç', 'c').replace('ş', 's').replace('ı', 'i').replace('ğ', 'g').replace('ü', 'u').replace('ö', 'o');
    return `stadium-lights-${team}`;
  }

  getChampionSpotlightClass(teamName: string): string {
    const team = teamName.toLowerCase().replace('ç', 'c').replace('ş', 's').replace('ı', 'i').replace('ğ', 'g').replace('ü', 'u').replace('ö', 'o');
    return `champion-spotlight-${team}`;
  }

  getVictorySmokeClass(teamName: string): string {
    const team = teamName.toLowerCase().replace('ç', 'c').replace('ş', 's').replace('ı', 'i').replace('ğ', 'g').replace('ü', 'u').replace('ö', 'o');
    return `victory-smoke-${team}`;
  }

  // New functions for live stats
  getTopScorer(): string {
    if (this.currentStandings.length === 0) return 'Henüz veri yok';
    
    const topScorer = this.currentStandings.reduce((prev, current) => 
      (current.team.goalsFor > prev.team.goalsFor) ? current : prev
    );
    return `${topScorer.team.name} (${topScorer.team.goalsFor})`;
  }

  getMostWins(): string {
    if (this.currentStandings.length === 0) return 'Henüz veri yok';
    
    const mostWins = this.currentStandings.reduce((prev, current) => 
      (current.team.won > prev.team.won) ? current : prev
    );
    return `${mostWins.team.name} (${mostWins.team.won})`;
  }

  getThisWeekStatus(): string {
    const playedMatches = this.getPlayedMatches();
    
    if (playedMatches === 0) {
      return 'Sezon başlamadı';
    } else if (this.currentWeek > 6) {
      return 'Sezon tamamlandı';
    } else {
      // Bu haftanın maçlarını kontrol et
      const currentWeekMatches = this.currentWeekMatches.find(wm => wm.week === this.currentWeek);
      if (!currentWeekMatches) {
        return 'Maçlar bekleniyor';
      }
      
      // Maçlar oynanmış mı kontrol et
      const hasPlayedMatches = currentWeekMatches.matches.some(match => 
        match.homeScore !== null && match.awayScore !== null
      );
      
      if (hasPlayedMatches) {
        return 'Maçlar oynandı';
      } else {
        return 'Maçlar bekleniyor';
      }
    }
  }

  getLeagueLeader(): string {
    if (this.currentStandings.length === 0) return 'Henüz veri yok';
    
    const leader = this.currentStandings[0]; // Standings are already sorted by points
    return leader.team.name;
  }

  getTopScorerGoals(): number {
    if (this.currentStandings.length === 0) return 0;
    
    const topScorer = this.currentStandings.reduce((prev, current) => 
      (current.team.goalsFor > prev.team.goalsFor) ? current : prev
    );
    return topScorer.team.goalsFor;
  }

  getMostWinsCount(): number {
    if (this.currentStandings.length === 0) return 0;
    
    const mostWins = this.currentStandings.reduce((prev, current) => 
      (current.team.won > prev.team.won) ? current : prev
    );
    return mostWins.team.won;
  }

  getCurrentWeekName(): string {
    const weekNames = ['1. Hafta', '2. Hafta', '3. Hafta', '4. Hafta', '5. Hafta', '6. Hafta'];
    return weekNames[this.currentWeek - 1] || 'Hafta';
  }

  getLeaderPoints(): number {
    if (this.currentStandings.length === 0) return 0;
    
    const leader = this.currentStandings[0];
    return leader.team.points;
  }

  getTotalGoals(): number {
    return this.currentStandings.reduce((total, team) => total + team.team.goalsFor, 0);
  }

  getAverageGoalsPerMatch(): number {
    const totalGoals = this.getTotalGoals();
    const playedMatches = this.getPlayedMatches();
    return playedMatches > 0 ? totalGoals / playedMatches : 0;
  }


}