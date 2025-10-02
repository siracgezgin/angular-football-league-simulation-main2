/**
 * Liga simülasyon servisi - Futbol ligi simülasyonu için tüm işlemleri yönetir
 * 
 * Bu servis şu işlemleri gerçekleştirir:
 * - Takımları başlatma
 * - Fikstür oluşturma
 * - Maç simülasyonu
 * - Sıralama hesaplama
 * - Şampiyonluk ihtimali hesaplama
 */

import { Injectable } from '@angular/core';
import { Observable, of, delay, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { Team } from '../models/team.model';
import { Match, MatchResult } from '../models/match.model';
import { LEAGUE_CONSTANTS } from '../models/league.constants';

@Injectable({
  providedIn: 'root'
})
export class LeagueSimulationService {

  constructor() { }

  /**
   * Liga başlangıçında takımları oluşturur
   * 
   * @returns Observable<Team[]> - Oluşturulan takım listesi
   */
  initializeTeams(): Observable<Team[]> {
    // Sabitlerden takım isimlerini al ve takım objeleri oluştur
    const teams: Team[] = LEAGUE_CONSTANTS.TEAM_NAMES.map((name, index) => ({
      id: index + 1,                    // Benzersiz ID (1'den başlar)
      name,                             // Takım adı
      played: 0,                        // Başlangıçta oynanan maç sayısı 0
      won: 0,                           // Başlangıçta kazanılan maç sayısı 0
      drawn: 0,                         // Başlangıçta berabere biten maç sayısı 0
      lost: 0,                          // Başlangıçta kaybedilen maç sayısı 0
      goalsFor: 0,                      // Başlangıçta atılan gol sayısı 0
      goalsAgainst: 0,                  // Başlangıçta yenilen gol sayısı 0
      goalDifference: 0,                // Başlangıçta gol farkı 0
      points: 0,                        // Başlangıçta puan 0
      strength: this.getRandomTeamStrength() // Rastgele takım gücü (1-5 arası)
    }));

    // 500ms gecikme ile simülasyon hissi ver
    return of(teams).pipe(delay(500));
  }

    /**
   * Fikstürü oluşturur (tüm takımların birbirleriyle oynayacağı maçlar)
   * Round Robin algoritması kullanarak çift devreli lig sistemi oluşturur
   * 
   * @param teams - Takım listesi
   * @returns Observable<Match[]> - Oluşturulan fikstür
   */
  generateFixture(teams: Team[]): Observable<Match[]> {
    // Takım listesi kontrolü
    if (!teams || teams.length === 0) {
      return throwError(() => new Error('Takım listesi boş olamaz'));
    }

    try {
      console.log('🔧 Fikstür oluşturuluyor...');
      console.log('📋 Takımlar:', teams.map(t => `${t.id}:${t.name}`).join(', '));
      
      const matches: Match[] = [];
      let matchId = 1;

      // İlk devre maçları (her takım diğer takımlarla bir kez oynar)
      const firstHalfMatches = this.generateFirstHalfMatches(teams, matchId);
      console.log('📅 İlk devre maçları:', firstHalfMatches.length, 'maç');
      firstHalfMatches.forEach(match => {
        console.log(`  Hafta ${match.week}: ${match.homeTeam.name} vs ${match.awayTeam.name} (ID: ${match.id})`);
      });
      
      matches.push(...firstHalfMatches);

      // İkinci devre maçları (ters fikstür - ev sahibi/deplasman değişir)
      const secondHalfMatches = this.generateSecondHalfMatches(firstHalfMatches, firstHalfMatches.length + 1);
      console.log('📅 İkinci devre maçları:', secondHalfMatches.length, 'maç');
      secondHalfMatches.forEach(match => {
        console.log(`  Hafta ${match.week}: ${match.homeTeam.name} vs ${match.awayTeam.name} (ID: ${match.id})`);
      });
      
      matches.push(...secondHalfMatches);

      console.log('✅ Toplam maç sayısı:', matches.length);
      console.log('📊 Hafta dağılımı:', matches.reduce((acc: { [key: number]: number }, m) => {
        acc[m.week] = (acc[m.week] || 0) + 1;
        return acc;
      }, {}));

      // 300ms gecikme ile fikstür oluşturma simülasyonu
      return of(matches).pipe(
        delay(300),
        catchError(this.handleError<Match[]>('generateFixture'))
      );
    } catch (error) {
      return throwError(() => new Error(`Fikstür oluşturma hatası: ${error}`));
    }
  }

  /**
   * Belirli bir haftanın maçlarını oynatır
   * 
   * @param matches - Tüm maçların listesi
   * @param week - Oynatılacak hafta numarası
   * @returns Observable<Match[]> - Güncellenmiş maç listesi
   */
  playWeekMatches(matches: Match[], week: number): Observable<Match[]> {
    console.log(`🎮 Hafta ${week} maçları oynatılıyor...`);
    console.log(`📊 Toplam maç sayısı:`, matches.length);
    console.log(`🔍 Aranan hafta: ${week}`);
    
    // Tüm maçları kontrol et ve debug bilgisi ver
    matches.forEach((match, index) => {
      console.log(`  Maç ${index + 1}: Hafta ${match.week}, ${match.homeTeam.name} vs ${match.awayTeam.name}, Oynandı: ${match.isPlayed}`);
    });
    
    // Belirtilen haftanın oynanmamış maçlarını bul
    const weekMatches = matches.filter(match => match.week === week && !match.isPlayed);
    console.log(`✅ Hafta ${week} için bulunan maç sayısı:`, weekMatches.length);
    
    if (weekMatches.length === 0) {
      console.log(`❌ Hafta ${week} için maç bulunamadı!`);
      console.log(`🔍 Mevcut haftalar:`, [...new Set(matches.map(m => m.week))].sort((a, b) => a - b));
    }
    
    // Maçları simüle et ve sonuçları güncelle
    const updatedMatches = matches.map(match => {
      if (match.week === week && !match.isPlayed) {
        // Maç simülasyonu yap
        const result = this.simulateMatch(
          match.homeTeam.id, 
          match.awayTeam.id,
          this.getTeamStrengthById(match.homeTeam.id),
          this.getTeamStrengthById(match.awayTeam.id)
        );
        
        // Maç sonuçlarını güncelle
        return {
          ...match,
          homeScore: result.homeScore,
          awayScore: result.awayScore,
          isPlayed: true,
          result: result.result
        };
      }
      return match;
    });

    // 800ms gecikme ile maç oynatma simülasyonu
    return of(updatedMatches).pipe(delay(800));
  }

  /**
   * Tüm sezonun geri kalanını oynatır
   * Mevcut haftadan itibaren tüm oynanmamış maçları simüle eder
   * 
   * @param matches - Tüm maçların listesi
   * @param currentWeek - Mevcut hafta numarası
   * @returns Observable<Match[]> - Güncellenmiş maç listesi
   */
  playAllRemainingSeason(matches: Match[], currentWeek: number): Observable<Match[]> {
    let updatedMatches = [...matches];

    // Mevcut haftadan son haftaya kadar tüm maçları oynat
    for (let week = currentWeek; week <= LEAGUE_CONSTANTS.TOTAL_WEEKS; week++) {
      updatedMatches = updatedMatches.map(match => {
        if (match.week === week && !match.isPlayed) {
          // Maç simülasyonu yap
          const result = this.simulateMatch(
            match.homeTeam.id,
            match.awayTeam.id,
            this.getTeamStrengthById(match.homeTeam.id),
            this.getTeamStrengthById(match.awayTeam.id)
          );

          // Maç sonuçlarını güncelle
          return {
            ...match,
            homeScore: result.homeScore,
            awayScore: result.awayScore,
            isPlayed: true,
            result: result.result
          };
        }
        return match;
      });
    }

    // 1200ms gecikme ile tüm sezon oynatma simülasyonu
    return of(updatedMatches).pipe(delay(1200));
  }

  /**
   * Maç sonucunu manuel olarak düzenler
   * 
   * @param matches - Tüm maçların listesi
   * @param matchId - Düzenlenecek maçın ID'si
   * @param homeScore - Ev sahibi takım gol sayısı
   * @param awayScore - Deplasman takım gol sayısı
   * @returns Observable<Match> - Güncellenmiş maç
   */
  editMatchResult(matches: Match[], matchId: number, homeScore: number, awayScore: number): Observable<Match> {
    // Düzenlenecek maçı bul
    const matchToEdit = matches.find(match => match.id === matchId);
    
    if (!matchToEdit) {
      throw new Error('Maç bulunamadı');
    }

    // Maç sonucunu belirle
    const result = this.determineResult(homeScore, awayScore);
    
    // Maç bilgilerini güncelle
    const updatedMatch: Match = {
      ...matchToEdit,
      homeScore,
      awayScore,
      isPlayed: true,
      result
    };

    // 200ms gecikme ile düzenleme simülasyonu
    return of(updatedMatch).pipe(delay(200));
  }

  /**
   * Tek maç simülasyonu - İki takım arasında maç sonucunu simüle eder
   * 
   * @param homeTeamId - Ev sahibi takım ID'si
   * @param awayTeamId - Deplasman takım ID'si
   * @param homeStrength - Ev sahibi takım gücü
   * @param awayStrength - Deplasman takım gücü
   * @returns Maç sonucu (gol sayıları ve sonuç)
   */
  private simulateMatch(homeTeamId: number, awayTeamId: number, homeStrength: number, awayStrength: number): {
    homeScore: number;
    awayScore: number;
    result: MatchResult;
  } {
    // Ev sahibi avantajı (%30 bonus)
    const homeAdvantage = 0.3;
    const adjustedHomeStrength = homeStrength + homeAdvantage;
    
    // Takım gücüne göre gol sayılarını belirle
    const homeScore = this.generateGoalCount(adjustedHomeStrength);
    const awayScore = this.generateGoalCount(awayStrength);
    
    // Maç sonucunu belirle
    const result = this.determineResult(homeScore, awayScore);

    return {
      homeScore,
      awayScore,
      result
    };
  }

  /**
   * Takım gücüne göre gol sayısı üretir
   * Rastgele sayı üretimi ile gerçekçi gol dağılımı oluşturur
   * 
   * @param strength - Takım gücü (1-5 arası)
   * @returns Gol sayısı (0-5 arası)
   */
  private generateGoalCount(strength: number): number {
    // Takım gücünü 0.2-1.0 arası şansa çevir
    const baseChance = strength / 5;
    const random = Math.random();
    
    // Gol dağılımı (güçlü takımlar daha fazla gol atar)
    if (random < 0.1) return 0; // %10 şansla 0 gol
    if (random < 0.3 + (baseChance * 0.2)) return 1; // Güce göre değişen şansla 1 gol
    if (random < 0.7 + (baseChance * 0.15)) return 2; // 2 gol
    if (random < 0.9 + (baseChance * 0.1)) return 3;  // 3 gol
    if (random < 0.98) return 4; // Nadir 4 gol
    return 5; // Çok nadir 5 gol
  }

  /**
   * Gol sayılarına göre maç sonucunu belirler
   * 
   * @param homeScore - Ev sahibi takım gol sayısı
   * @param awayScore - Deplasman takım gol sayısı
   * @returns Maç sonucu enum değeri
   */
  private determineResult(homeScore: number, awayScore: number): MatchResult {
    if (homeScore > awayScore) return MatchResult.HOME_WIN;
    if (homeScore < awayScore) return MatchResult.AWAY_WIN;
    return MatchResult.DRAW;
  }

  /**
   * Rastgele takım gücü üretir (1-5 arası)
   * 
   * @returns Rastgele takım gücü değeri
   */
  private getRandomTeamStrength(): number {
    return Math.floor(Math.random() * 
      (LEAGUE_CONSTANTS.TEAM_STRENGTH.MAX - LEAGUE_CONSTANTS.TEAM_STRENGTH.MIN + 1)) + 
      LEAGUE_CONSTANTS.TEAM_STRENGTH.MIN;
  }

  /**
   * Takım ID'sine göre takım gücünü bulur
   * 
   * @param teamId - Takım ID'si
   * @returns Takım gücü değeri
   */
  private getTeamStrengthById(teamId: number): number {
    // Sabit güç değerleri (gerçek uygulamada store'dan alınabilir)
    const strengthMap: { [key: number]: number } = {
      1: 4, // Galatasaray
      2: 4, // Fenerbahçe
      3: 3, // Beşiktaş
      4: 3  // Trabzonspor
    };
    
    return strengthMap[teamId] || LEAGUE_CONSTANTS.TEAM_STRENGTH.DEFAULT;
  }

  /**
   * Takım ID'sine göre takım adını bulur
   * 
   * @param teamId - Takım ID'si
   * @returns Takım adı
   */
  private getTeamNameById(teamId: number): string {
    const nameMap: { [key: number]: string } = {
      1: 'Galatasaray',
      2: 'Fenerbahçe',
      3: 'Beşiktaş',
      4: 'Trabzonspor'
    };
    
    return nameMap[teamId] || 'Bilinmeyen Takım';
  }

  /**
   * Şampiyonluk ihtimallerini hesaplar (Monte Carlo simülasyonu)
   * Kalan maçları 1000 kez simüle ederek her takımın şampiyonluk şansını hesaplar
   * 
   * @param teams - Takım listesi
   * @param remainingMatches - Oynanmamış maçlar
   * @returns Observable<{ [teamId: number]: number }> - Takım ID'sine göre şampiyonluk ihtimali yüzdesi
   */
  calculateChampionshipChances(teams: Team[], remainingMatches: Match[]): Observable<{ [teamId: number]: number }> {
    const simulations = 1000; // Simülasyon sayısı
    const wins: { [teamId: number]: number } = {};
    
    // Başlangıç değerleri - her takımın kazanma sayısını sıfırla
    teams.forEach(team => {
      wins[team.id] = 0;
    });

    // Monte Carlo simülasyonu - kalan maçları 1000 kez simüle et
    for (let i = 0; i < simulations; i++) {
      const simulatedResults = this.simulateRemainingMatches(teams, remainingMatches);
      const finalStandings = this.calculateFinalStandings(teams, simulatedResults);
      const champion = finalStandings[0]; // İlk sıradaki takım şampiyon
      wins[champion.id]++;
    }

    // Yüzdelik hesaplama - her takımın kazanma oranını hesapla
    const chances: { [teamId: number]: number } = {};
    teams.forEach(team => {
      chances[team.id] = (wins[team.id] / simulations) * 100;
    });

    return of(chances).pipe(delay(500));
  }

  /**
   * Kalan maçları simüle eder (Monte Carlo için)
   * 
   * @param teams - Takım listesi
   * @param remainingMatches - Oynanmamış maçlar
   * @returns Simüle edilmiş maç sonuçları
   */
  private simulateRemainingMatches(teams: Team[], remainingMatches: Match[]): Match[] {
    return remainingMatches.map(match => {
      const homeTeam = teams.find(t => t.id === match.homeTeam.id);
      const awayTeam = teams.find(t => t.id === match.awayTeam.id);
      
      // Maç simülasyonu yap
      const result = this.simulateMatch(
        match.homeTeam.id,
        match.awayTeam.id,
        this.getTeamStrengthById(match.homeTeam.id),
        this.getTeamStrengthById(match.awayTeam.id)
      );

      // Simüle edilmiş maç sonucunu döndür
      return {
        ...match,
        homeScore: result.homeScore,
        awayScore: result.awayScore,
        isPlayed: true,
        result: result.result
      };
    });
  }

  /**
   * Final sıralamayı hesaplar (Monte Carlo simülasyonu için)
   * Simüle edilmiş maç sonuçlarına göre takımları sıralar
   * 
   * @param teams - Takım listesi
   * @param simulatedMatches - Simüle edilmiş maç sonuçları
   * @returns Sıralanmış takım listesi
   */
  private calculateFinalStandings(teams: Team[], simulatedMatches: Match[]): Team[] {
    // Mevcut puanları ve gol farklarını al
    const teamsWithPoints = teams.map(team => {
      let points = team.points;
      let goalDiff = team.goalDifference;

      // Simüle edilmiş maçlardan puanları hesapla
      simulatedMatches.forEach(match => {
        if (match.homeTeam.id === team.id) {
          if (match.result === MatchResult.HOME_WIN) {
            points += LEAGUE_CONSTANTS.POINTS.WIN;
          } else if (match.result === MatchResult.DRAW) {
            points += LEAGUE_CONSTANTS.POINTS.DRAW;
          }
        } else if (match.awayTeam.id === team.id) {
          if (match.result === MatchResult.AWAY_WIN) {
            points += LEAGUE_CONSTANTS.POINTS.WIN;
          } else if (match.result === MatchResult.DRAW) {
            points += LEAGUE_CONSTANTS.POINTS.DRAW;
          }
        }
      });

      return { ...team, points, goalDifference: goalDiff };
    });

    // Sıralama kuralları: 1) Puan, 2) Gol farkı, 3) Alfabetik
    return teamsWithPoints.sort((a, b) => {
      if (a.points !== b.points) return b.points - a.points;
      if (a.goalDifference !== b.goalDifference) return b.goalDifference - a.goalDifference;
      return a.name.localeCompare(b.name);
    });
  }

  /**
   * Hata yönetimi - RxJS operatörleri için hata yakalama
   * 
   * @param operation - İşlem adı (debug için)
   * @param result - Hata durumunda döndürülecek varsayılan değer
   * @returns Hata yakalama fonksiyonu
   */
  private handleError<T>(operation = 'operation', result?: T) {
    return (error: any): Observable<T> => {
      console.error(`${operation} failed: ${error.message}`);
      return of(result as T);
    };
  }

  /**
   * İlk devre maçlarını oluşturur - Round Robin algoritması kullanır
   * 
   * @param teams - Takım listesi
   * @param startMatchId - Başlangıç maç ID'si
   * @returns İlk devre maçları
   */
  private generateFirstHalfMatches(teams: Team[], startMatchId: number): Match[] {
    const matches: Match[] = [];
    let matchId = startMatchId;
    
    console.log('🏆 İlk devre fikstürü oluşturuluyor...');
    console.log('📋 Takımlar:', teams.map(t => t.name));
    
    // Round Robin algoritması ile düzgün fikstür oluştur
    const firstLegMatches = this.generateRoundRobinFixtures(teams, 1, matchId);
    matches.push(...firstLegMatches);

    return matches;
  }

  /**
   * Takımları rastgele karıştırır (Fisher-Yates algoritması)
   * 
   * @param teams - Karıştırılacak takım listesi
   * @returns Karıştırılmış takım listesi
   */
  private shuffleTeams(teams: Team[]): Team[] {
    const shuffled = [...teams];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
  }

  /**
   * Herhangi bir array'i rastgele karıştırır (Fisher-Yates algoritması)
   * 
   * @param array - Karıştırılacak array
   * @returns Karıştırılmış array
   */
  private shuffleArray<T>(array: T[]): T[] {
    const shuffled = [...array];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
  }

  /**
   * Round Robin fikstür algoritması - Her takım her hafta sadece bir kez oynar
   * Klasik Round Robin algoritması ile adil fikstür oluşturur
   * 
   * @param teams - Takım listesi
   * @param startWeek - Başlangıç hafta numarası
   * @param startMatchId - Başlangıç maç ID'si
   * @returns Round Robin ile oluşturulmuş maçlar
   */
  private generateRoundRobinFixtures(teams: Team[], startWeek: number, startMatchId: number): Match[] {
    const matches: Match[] = [];
    const numTeams = teams.length;
    let matchId = startMatchId;
    
    console.log('🏆 Round Robin fikstür oluşturuluyor...');
    console.log('📋 Takımlar:', teams.map(t => t.name));
    
    // Takımları rastgele karıştır
    const shuffledTeams = this.shuffleTeams([...teams]);

    const totalWeeks = numTeams - 1; // N-1 hafta gerekli
    const matchesPerWeek = numTeams / 2; // Her hafta N/2 maç

    // Her hafta için maçları oluştur
    for (let week = 0; week < totalWeeks; week++) {
      const weekMatches: Match[] = [];
      const weekNumber = startWeek + week;

      // Bu haftanın maçlarını oluştur
      for (let i = 0; i < matchesPerWeek; i++) {
        const homeTeam = shuffledTeams[i];
        const awayTeam = shuffledTeams[numTeams - 1 - i];

        weekMatches.push({
          id: matchId++,
          week: weekNumber,
          homeTeam: { id: homeTeam.id, name: homeTeam.name },
          awayTeam: { id: awayTeam.id, name: awayTeam.name },
          homeScore: null,
          awayScore: null,
          isPlayed: false
        });
      }
      matches.push(...weekMatches);
      
      // Son hafta değilse takımları döndür
      if (week < totalWeeks - 1) {
        this.rotateTeams(shuffledTeams);
      }
    }
    
    return matches;
  }

  /**
   * Round Robin için takımları döndürür - Düzeltilmiş versiyon
   * Round Robin algoritmasında her hafta sonrası takım sıralamasını değiştirir
   * 
   * @param teams - Döndürülecek takım listesi
   */
  private rotateTeams(teams: Team[]): void {
    if (teams.length <= 2) return;
    
    // Tüm takımları saat yönünde döndür (ilk takım da dahil)
    const firstTeam = teams[0];
    const lastTeam = teams[teams.length - 1];
    const middleTeams = teams.slice(1, -1);
    
    // Yeni sıralama: son takım başa, ilk takım ikinci pozisyona, diğerleri kaydırılır
    teams.length = 0;
    teams.push(lastTeam, firstTeam, ...middleTeams);
  }


  /**
   * İkinci devre maçlarını oluşturur
   * İlk devre maçlarının tersini alarak çift devreli lig sistemi oluşturur
   * 
   * @param firstHalfMatches - İlk devre maçları
   * @param startMatchId - Başlangıç maç ID'si
   * @returns İkinci devre maçları
   */
  private generateSecondHalfMatches(firstHalfMatches: Match[], startMatchId: number): Match[] {
    const matches: Match[] = [];
    let matchId = startMatchId;
    
    // İkinci devre: İlk devre maçlarının tersi (4-6. haftalar)
    // Her takım diğer takımlarla 2 kez oynar (ev sahibi + deplasman)
    firstHalfMatches.forEach(match => {
      matches.push({
        id: matchId++,
        week: match.week + 3, // 4, 5, 6. haftalar
        homeTeam: match.awayTeam, // Ev sahibi takım artık deplasman
        awayTeam: match.homeTeam, // Deplasman takım artık ev sahibi
        homeScore: null,
        awayScore: null,
        isPlayed: false
      });
    });

    return matches;
  }
}