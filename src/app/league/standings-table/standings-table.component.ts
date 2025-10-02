/**
 * Puan tablosu komponenti - Takım sıralamasını görüntüler
 * 
 * Bu komponent şu işlevleri yerine getirir:
 * - Takım sıralaması tablosu
 * - Arama ve filtreleme
 * - Sıralama işlemleri
 * - Takım performans göstergeleri
 * - Pozisyon bazlı stil uygulama
 */

import { Component, Input, Output, EventEmitter, OnChanges, SimpleChanges, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TeamStats } from '../../common/models/team.model';

// PrimeNG Modules
import { TableModule } from 'primeng/table';
import { RippleModule } from 'primeng/ripple';

@Component({
  selector: 'app-standings-table',
  templateUrl: './standings-table.component.html',
  styleUrls: ['./standings-table.component.scss'],
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, FormsModule, TableModule, RippleModule]
})
export class StandingsTableComponent implements OnChanges {
  // Input özellikleri
  /** Takım sıralaması listesi */
  @Input() standings: TeamStats[] = [];
  /** Sezon bitiş durumu */
  @Input() isSeasonFinished: boolean = false;
  
  // Output özellikleri
  /** Takım tıklama eventi */
  @Output() teamClick = new EventEmitter<TeamStats>();

  // Component değişkenleri
  /** Görüntülenen sıralama (filtrelenmiş) */
  displayedStandings: TeamStats[] = [];
  /** Mevcut tarih */
  currentDate = new Date();
  /** Arama terimi */
  searchTerm: string = '';
  /** Sıralama alanı */
  sortField: string = 'position';
  /** Sıralama yönü */
  sortDirection: 'asc' | 'desc' = 'asc';

  /**
   * Input değişikliklerini dinler ve gerekli güncellemeleri yapar
   * 
   * @param changes - Değişen input'lar
   */
  ngOnChanges(changes: SimpleChanges): void {
    if (changes['standings']) {
      this.displayedStandings = [...this.standings];
      this.applyFiltersAndSort();
    }
  }

  /**
   * Takım tıklama işleyicisi - Parent component'e event gönderir
   * 
   * @param teamStats - Tıklanan takım istatistikleri
   */
  onTeamClick(teamStats: TeamStats): void {
    this.teamClick.emit(teamStats);
  }

  /**
   * Angular trackBy fonksiyonu - Performans optimizasyonu için
   * 
   * @param index - Array index
   * @param teamStat - Takım istatistikleri
   * @returns Takım ID'si
   */
  trackByTeam(index: number, teamStat: TeamStats): string {
    return teamStat.team.id.toString();
  }

  /**
   * Pozisyona göre CSS sınıfı döndürür (Avrupa kupaları ve küme düşme)
   * 
   * @param position - Takım pozisyonu
   * @returns Tailwind CSS sınıfları
   */
  getPositionClass(position: number): string {
    switch (position) {
      case 1:
        // UEFA Şampiyonlar Ligi - Grup Aşaması
        return 'bg-gradient-to-r from-yellow-50 to-amber-100 border-l-4 border-yellow-500 hover:from-yellow-100 hover:to-amber-200';
      case 2:
        // Avrupa Ligi - Eleme Turu
        return 'bg-gradient-to-r from-green-50 to-emerald-100 border-l-4 border-green-500 hover:from-green-100 hover:to-emerald-200';
      case 3:
        // Avrupa Konferans Ligi - Eleme Turu (3. sıra için)
        return 'bg-gradient-to-r from-blue-50 to-indigo-100 border-l-4 border-blue-500 hover:from-blue-100 hover:to-indigo-200';
      case 4:
        // Küme Düşme
        return 'bg-gradient-to-r from-red-50 to-rose-100 border-l-4 border-red-500 hover:from-red-100 hover:to-rose-200';
      default:
        return 'hover:bg-gray-50';
    }
  }

  /**
   * Pozisyona göre ikon döndürür
   * 
   * @param position - Takım pozisyonu
   * @returns PrimeNG ikon sınıfı
   */
  getPositionIcon(position: number): string {
    switch (position) {
      case 1:
        return 'pi pi-trophy';
      case 2:
        return 'pi pi-medal';
      case 3:
        return 'pi pi-star';
      default:
        return '';
    }
  }

  /**
   * Gol farkını formatlar (+ işareti ile)
   * 
   * @param diff - Gol farkı
   * @returns Formatlanmış gol farkı
   */
  formatGoalDifference(diff: number): string {
    if (diff > 0) {
      return `+${diff}`;
    } else if (diff < 0) {
      return diff.toString(); // Zaten negatif işaret var
    } else {
      return '0';
    }
  }

  /**
   * Arama değişikliği işleyicisi - Filtreleri yeniden uygular
   */
  onSearchChange(): void {
    this.applyFiltersAndSort();
  }

  /**
   * Sıralama işlemi - Belirtilen alana göre sıralar
   * 
   * @param field - Sıralanacak alan
   */
  sortBy(field: string): void {
    if (this.sortField === field) {
      this.sortDirection = this.sortDirection === 'asc' ? 'desc' : 'asc';
    } else {
      this.sortField = field;
      this.sortDirection = 'asc';
    }
    this.applyFiltersAndSort();
  }

  /**
   * Filtreleri ve sıralamayı uygular - Arama ve sıralama işlemlerini gerçekleştirir
   */
  private applyFiltersAndSort(): void {
    let filtered = [...this.standings];

    // Arama filtresini uygula
    if (this.searchTerm.trim()) {
      const searchLower = this.searchTerm.toLowerCase().trim();
      filtered = filtered.filter(teamStat => 
        teamStat.team.name.toLowerCase().includes(searchLower)
      );
    }

    // Sıralamayı uygula
    filtered.sort((a, b) => {
      let aValue: any;
      let bValue: any;

      switch (this.sortField) {
        case 'position':
          aValue = a.position;
          bValue = b.position;
          break;
        case 'points':
          aValue = a.team.points;
          bValue = b.team.points;
          break;
        case 'name':
          aValue = a.team.name.toLowerCase();
          bValue = b.team.name.toLowerCase();
          break;
        default:
          aValue = a.position;
          bValue = b.position;
      }

      if (aValue < bValue) {
        return this.sortDirection === 'asc' ? -1 : 1;
      }
      if (aValue > bValue) {
        return this.sortDirection === 'asc' ? 1 : -1;
      }
      return 0;
    });

    this.displayedStandings = filtered;
  }

  /**
   * Takım rengini döndürür - Grafik ve görselleştirme için
   * 
   * @param teamName - Takım adı
   * @returns Hex renk kodu
   */
  getTeamColor(teamName: string): string {
    const teamColors: { [key: string]: string } = {
      'Galatasaray': '#dc2626',
      'Fenerbahçe': '#1e40af', 
      'Beşiktaş': '#1f2937',
      'Trabzonspor': '#b91c1c',
      'Başakşehir': '#059669',
      'Alanyaspor': '#7c3aed',
      'Antalyaspor': '#ea580c',
      'Gaziantep FK': '#0891b2',
      'Hatayspor': '#be123c',
      'İstanbulspor': '#4338ca',
      'Kayserispor': '#ca8a04',
      'Konyaspor': '#16a34a',
      'Pendikspor': '#9333ea',
      'Rizespor': '#dc2626',
      'Sivasspor': '#0891b2',
      'Kasımpaşa': '#1f2937',
      'Fatih Karagümrük': '#7c2d12',
      'Adana Demirspor': '#1e40af'
    };
    return teamColors[teamName] || '#6b7280';
  }

  /**
   * Gol yüzdesini hesaplar - Görselleştirme için
   * 
   * @param goals - Gol sayısı
   * @returns Yüzde değeri (0-100)
   */
  getGoalPercentage(goals: number): number {
    const maxGoals = Math.max(...this.standings.map(s => Math.max(s.team.goalsFor, s.team.goalsAgainst)));
    return maxGoals > 0 ? (goals / maxGoals) * 100 : 0;
  }

  /**
   * Puan yüzdesini hesaplar - Görselleştirme için
   * 
   * @param points - Puan sayısı
   * @returns Yüzde değeri (0-100)
   */
  getPointsPercentage(points: number): number {
    const maxPoints = Math.max(...this.standings.map(s => s.team.points));
    return maxPoints > 0 ? (points / maxPoints) * 100 : 0;
  }
}