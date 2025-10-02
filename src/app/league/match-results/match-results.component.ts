/**
 * Maç sonuçları komponenti - Haftalık maç sonuçlarını görüntüler
 * 
 * Bu komponent şu işlevleri yerine getirir:
 * - Haftalık maç sonuçlarını listeleme
 * - Maç durumlarını gösterme
 * - Skor formatlaması
 * - Maç düzenleme işlemleri
 */

import { Component, Input, Output, EventEmitter, OnChanges, SimpleChanges, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { WeekMatches, Match } from '../../common/models/match.model';

// PrimeNG Modules
import { DialogModule } from 'primeng/dialog';
import { InputNumberModule } from 'primeng/inputnumber';
import { ButtonModule } from 'primeng/button';
import { SkeletonModule } from 'primeng/skeleton';
import { RippleModule } from 'primeng/ripple';

@Component({
  selector: 'app-match-results',
  templateUrl: './match-results.component.html',
  styleUrls: ['./match-results.component.scss'],
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, FormsModule, DialogModule, InputNumberModule, ButtonModule, SkeletonModule, RippleModule]
})
export class MatchResultsComponent implements OnChanges {
  /** Haftalık maçlar listesi */
  @Input() weeklyMatches: WeekMatches[] = [];
  /** Seçili hafta numarası */
  @Input() selectedWeek: number = 1;
  /** Yükleme durumu */
  @Input() loading: boolean = false;
  /** Mevcut haftanın maçları */
  currentWeekMatches: Match[] = [];

  /**
   * Input değişikliklerini dinler ve gerekli güncellemeleri yapar
   * 
   * @param changes - Değişen input'lar
   */
  ngOnChanges(changes: SimpleChanges) {
    if (changes['weeklyMatches'] || changes['selectedWeek']) {
      this.loadCurrentWeekMatches();
    }
  }

  /**
   * Mevcut haftanın maçlarını yükler - Seçili haftaya göre maçları filtreler
   */
  private loadCurrentWeekMatches() {
    const weekData = this.weeklyMatches.find(wm => wm.week === this.selectedWeek);
    this.currentWeekMatches = weekData ? weekData.matches : [];
  }

  /**
   * Maç sonucuna göre CSS sınıfı döndürür
   * 
   * @param match - Maç objesi
   * @returns CSS sınıf adı
   */
  getMatchResultClass(match: Match): string {
    if (!match.isPlayed) {
      return 'match-upcoming';
    }

    const homeScore = match.homeScore || 0;
    const awayScore = match.awayScore || 0;

    if (homeScore > awayScore) {
      return 'match-home-win';
    } else if (homeScore < awayScore) {
      return 'match-away-win';  
    } else {
      return 'match-draw';
    }
  }

  /**
   * Maç durumu metnini döndürür
   * 
   * @param match - Maç objesi
   * @returns Durum metni
   */
  getMatchStatusText(match: Match): string {
    if (!match.isPlayed) {
      return 'Oynanmadı';
    }
    return 'Oynanmış';
  }

  /**
   * Maç skorunu formatlar
   * 
   * @param match - Maç objesi
   * @returns Formatlanmış skor (örn: 2:1)
   */
  formatScore(match: Match): string {
    if (!match.isPlayed || match.homeScore === null || match.awayScore === null) {
      return '-:-';
    }
    return `${match.homeScore}:${match.awayScore}`;
  }


  /**
   * Skor için CSS sınıfı döndürür (kazanan/kaybeden/beraberlik)
   * 
   * @param isHomeTeam - Ev sahibi takım mı
   * @param match - Maç objesi
   * @returns CSS sınıf adı
   */
  getScoreClass(isHomeTeam: boolean, match: Match): string {
    if (!match.isPlayed) return '';
    
    const homeScore = match.homeScore || 0;
    const awayScore = match.awayScore || 0;
    
    if (homeScore === awayScore) return 'draw-score';
    
    const isWinner = isHomeTeam ? homeScore > awayScore : awayScore > homeScore;
    return isWinner ? 'winner-score' : 'loser-score';
  }

  /**
   * Angular trackBy fonksiyonu - Performans optimizasyonu için
   * 
   * @param index - Array index
   * @param match - Maç objesi
   * @returns Maç ID'si
   */
  trackByMatchId(index: number, match: Match): number {
    return match.id;
  }

  /**
   * Takım için CSS sınıfı döndürür (kazanan/kaybeden/beraberlik)
   * 
   * @param isHomeTeam - Ev sahibi takım mı
   * @param match - Maç objesi
   * @returns CSS sınıf adı
   */
  getTeamClass(isHomeTeam: boolean, match: Match): string {
    if (!match.isPlayed) return 'team-neutral';
    
    const homeScore = match.homeScore || 0;
    const awayScore = match.awayScore || 0;
    
    if (homeScore === awayScore) return 'team-draw';
    
    const isWinner = isHomeTeam ? homeScore > awayScore : awayScore > homeScore;
    return isWinner ? 'team-winner' : 'team-loser';
  }


  /**
   * Durum chip'i için CSS sınıfı döndürür
   * 
   * @param match - Maç objesi
   * @returns Tailwind CSS sınıfları
   */
  getStatusChipClass(match: Match): string {
    if (match.isPlayed) {
      return 'bg-green-100 text-green-800 border border-green-200';
    } else {
      return 'bg-blue-100 text-blue-800 border border-blue-200';
    }
  }

  /**
   * Skor kutusu için CSS sınıfı döndürür (maç durumuna göre)
   * 
   * @param match - Maç objesi
   * @returns Tailwind CSS sınıfları
   */
  getScoreBoxClass(match: Match): string {
    if (!match.isPlayed) {
      // Planlanmış/Oynanmamış - nötr ve minimal
      return 'px-3 py-1 rounded-lg bg-gray-50 border border-gray-200';
    } else {
      // Biten - hafif vurgu
      return 'px-3 py-1 rounded-lg bg-green-50 border border-green-200';
    }
  }
}