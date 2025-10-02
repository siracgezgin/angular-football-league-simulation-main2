/**
 * Liga reducer - NgRx store için state yönetimi
 * 
 * Bu dosya şu işlevleri yerine getirir:
 * - Action'ları dinler ve state'i günceller
 * - Sıralama hesaplama
 * - Takım istatistiklerini güncelleme
 * - Haftalık maç gruplandırma
 * - Şampiyonluk şansı hesaplama
 */

import { createReducer, on } from '@ngrx/store';
import { LeagueState, initialLeagueState } from '../../common/models/league-state.model';
import { Team, TeamStats } from '../../common/models/team.model';
import { Match, WeekMatches } from '../../common/models/match.model';
import { LEAGUE_CONSTANTS } from '../../common/models/league.constants';
import * as LeagueActions from './league.actions';

export const leagueReducer = createReducer(
  initialLeagueState,
  
  // Initialize League
  on(LeagueActions.initializeLeague, (state) => ({
    ...state,
    loading: true,
    error: null
  })),
  
  on(LeagueActions.initializeLeagueSuccess, (state, { teams, matches }) => ({
    ...state,
    teams,
    matches,
    standings: calculateStandings(teams, matches),
    weeklyMatches: groupMatchesByWeek(matches),
    loading: false,
    error: null,
    currentWeek: 1, // İlk hafta
    isSeasonFinished: false,
    champion: null
  })),
  
  on(LeagueActions.initializeLeagueFailure, (state, { error }) => ({
    ...state,
    loading: false,
    error
  })),
  
  // Play Next Week
  on(LeagueActions.playNextWeek, (state) => ({
    ...state,
    loading: true
  })),
  
  on(LeagueActions.playNextWeekSuccess, (state, { matches, currentWeek }) => {
    // TÜM FİKSTÜRÜ KORU! Sadece oynanmış maçları güncelle
    const updatedMatches = state.matches.map(match => {
      const updatedMatch = matches.find(m => m.id === match.id);
      return updatedMatch || match;
    });
    
    const updatedTeams = updateTeamsFromMatches(state.teams, updatedMatches);
    const updatedStandings = calculateStandings(state.teams, updatedMatches);
    const champion = currentWeek > LEAGUE_CONSTANTS.TOTAL_WEEKS ? 
      updatedStandings[0]?.team : null;
    
    return {
      ...state,
      matches: updatedMatches,  // TÜM FİKSTÜR (12 maç)
      teams: updatedTeams,
      standings: updatedStandings,
      weeklyMatches: groupMatchesByWeek(updatedMatches),  // TÜM HAFTALAR (6 hafta)
      currentWeek,
      isSeasonFinished: currentWeek > LEAGUE_CONSTANTS.TOTAL_WEEKS,  // 6'dan SONRA bitsin
      champion,
      loading: false
    };
  }),
  
  // Play All Season
  on(LeagueActions.playAllSeason, (state) => ({
    ...state,
    loading: true
  })),
  
  on(LeagueActions.playAllSeasonSuccess, (state, { allMatches, finalWeek }) => {
    const updatedTeams = updateTeamsFromMatches(state.teams, allMatches);
    const updatedStandings = calculateStandings(updatedTeams, allMatches);
    
    return {
      ...state,
      matches: allMatches,
      teams: updatedTeams,
      standings: updatedStandings,
      weeklyMatches: groupMatchesByWeek(allMatches),
      currentWeek: finalWeek,
      isSeasonFinished: true,
      champion: updatedStandings[0]?.team,
      loading: false
    };
  }),
  
  // Edit Match Result
  on(LeagueActions.editMatchResultSuccess, (state, { updatedMatch }) => {
    const updatedMatches = state.matches.map(match => 
      match.id === updatedMatch.id ? updatedMatch : match
    );
    const updatedTeams = updateTeamsFromMatches(state.teams, updatedMatches);
    const updatedStandings = calculateStandings(updatedTeams, updatedMatches);
    
    return {
      ...state,
      matches: updatedMatches,
      teams: updatedTeams,
      standings: updatedStandings,
      weeklyMatches: groupMatchesByWeek(updatedMatches)
    };
  }),
  
  // Reset League
  on(LeagueActions.resetLeague, () => initialLeagueState),
  
  // Loading
  on(LeagueActions.setLoading, (state, { loading }) => ({
    ...state,
    loading
  })),
  
  // Error handling
  on(LeagueActions.setError, (state, { error }) => ({
    ...state,
    error,
    loading: false
  })),
  
  on(LeagueActions.clearError, (state) => ({
    ...state,
    error: null
  }))
);

// Yardımcı fonksiyonlar
/**
 * Takım sıralamasını hesaplar - Oynanmış maçlara göre puan tablosu oluşturur
 * 
 * @param teams - Takım listesi
 * @param matches - Maç listesi
 * @returns Sıralanmış takım istatistikleri
 */
function calculateStandings(teams: Team[], matches: Match[]): TeamStats[] {
  // Takım istatistiklerini sıfırla
  const resetTeams = teams.map(team => ({
    ...team,
    played: 0,
    won: 0,
    drawn: 0,
    lost: 0,
    goalsFor: 0,
    goalsAgainst: 0,
    goalDifference: 0,
    points: 0
  }));

  // Oynanmış maçlardan istatistikleri hesapla
  const playedMatches = matches.filter(match => match.isPlayed);
  
  playedMatches.forEach(match => {
    const homeTeam = resetTeams.find(team => team.id === match.homeTeam.id);
    const awayTeam = resetTeams.find(team => team.id === match.awayTeam.id);
    
    if (homeTeam && awayTeam && match.homeScore !== null && match.awayScore !== null) {
      // Golleri güncelle
      homeTeam.goalsFor += match.homeScore;
      homeTeam.goalsAgainst += match.awayScore;
      awayTeam.goalsFor += match.awayScore;
      awayTeam.goalsAgainst += match.homeScore;
      
      // Oynanan maç sayısını güncelle
      homeTeam.played++;
      awayTeam.played++;
      
      // Maç sonucunu belirle ve puanları güncelle
      if (match.homeScore > match.awayScore) {
        // Ev sahibi galibiyeti
        homeTeam.won++;
        homeTeam.points += LEAGUE_CONSTANTS.POINTS.WIN;
        awayTeam.lost++;
      } else if (match.homeScore < match.awayScore) {
        // Deplasman galibiyeti
        awayTeam.won++;
        awayTeam.points += LEAGUE_CONSTANTS.POINTS.WIN;
        homeTeam.lost++;
      } else {
        // Beraberlik
        homeTeam.drawn++;
        homeTeam.points += LEAGUE_CONSTANTS.POINTS.DRAW;
        awayTeam.drawn++;
        awayTeam.points += LEAGUE_CONSTANTS.POINTS.DRAW;
      }
      
      // Gol farkını hesapla
      homeTeam.goalDifference = homeTeam.goalsFor - homeTeam.goalsAgainst;
      awayTeam.goalDifference = awayTeam.goalsFor - awayTeam.goalsAgainst;
    }
  });

  // Takımları sıralama kurallarına göre sırala
  const sortedTeams = resetTeams.sort((a, b) => {
    // 1. Puan (yüksekten düşüğe)
    if (a.points !== b.points) return b.points - a.points;
    
    // 2. Gol farkı (yüksekten düşüğe)
    if (a.goalDifference !== b.goalDifference) return b.goalDifference - a.goalDifference;
    
    // 3. Atılan gol (yüksekten düşüğe)
    if (a.goalsFor !== b.goalsFor) return b.goalsFor - a.goalsFor;
    
    // 4. Alfabetik sıra
    return a.name.localeCompare(b.name);
  });

  // Pozisyonlarla TeamStats oluştur
  return sortedTeams.map((team, index) => ({
    team,
    position: index + 1,
    isChampionshipPossible: isChampionshipPossible(team, sortedTeams, matches)
  }));
}

/**
 * Maçlardan takım istatistiklerini günceller
 * 
 * @param teams - Takım listesi
 * @param matches - Maç listesi
 * @returns Güncellenmiş takım listesi
 */
function updateTeamsFromMatches(teams: Team[], matches: Match[]): Team[] {
  return teams.map(team => {
    // Takımın oynadığı maçları bul
    const teamMatches = matches.filter(match => 
      (match.homeTeam.id === team.id || match.awayTeam.id === team.id) && match.isPlayed
    );
    
    // İstatistikleri sıfırla
    let stats = {
      played: 0,
      won: 0,
      drawn: 0,
      lost: 0,
      goalsFor: 0,
      goalsAgainst: 0,
      points: 0
    };
    
    teamMatches.forEach(match => {
      stats.played++;
      
      if (match.homeTeam.id === team.id) {
        stats.goalsFor += match.homeScore || 0;
        stats.goalsAgainst += match.awayScore || 0;
        
        if ((match.homeScore || 0) > (match.awayScore || 0)) {
          stats.won++;
          stats.points += LEAGUE_CONSTANTS.POINTS.WIN;
        } else if ((match.homeScore || 0) < (match.awayScore || 0)) {
          stats.lost++;
        } else {
          stats.drawn++;
          stats.points += LEAGUE_CONSTANTS.POINTS.DRAW;
        }
      } else {
        stats.goalsFor += match.awayScore || 0;
        stats.goalsAgainst += match.homeScore || 0;
        
        if ((match.awayScore || 0) > (match.homeScore || 0)) {
          stats.won++;
          stats.points += LEAGUE_CONSTANTS.POINTS.WIN;
        } else if ((match.awayScore || 0) < (match.homeScore || 0)) {
          stats.lost++;
        } else {
          stats.drawn++;
          stats.points += LEAGUE_CONSTANTS.POINTS.DRAW;
        }
      }
    });
    
    return {
      ...team,
      ...stats,
      goalDifference: stats.goalsFor - stats.goalsAgainst
    };
  });
}

/**
 * Maçları haftalara göre gruplar
 * 
 * @param matches - Maç listesi
 * @returns Haftalık gruplandırılmış maçlar
 */
function groupMatchesByWeek(matches: Match[]): WeekMatches[] {
  const weekGroups = matches.reduce((groups, match) => {
    const week = match.week;
    if (!groups[week]) {
      groups[week] = [];
    }
    groups[week].push(match);
    return groups;
  }, {} as { [week: number]: Match[] });

  return Object.keys(weekGroups).map(week => ({
    week: parseInt(week),
    matches: weekGroups[parseInt(week)]
  })).sort((a, b) => a.week - b.week);
}

/**
 * Takımın şampiyonluk şansının olup olmadığını hesaplar
 * 
 * @param team - Kontrol edilecek takım
 * @param allTeams - Tüm takımlar
 * @param matches - Tüm maçlar
 * @returns Şampiyonluk şansı var mı
 */
function isChampionshipPossible(team: Team, allTeams: Team[], matches: Match[]): boolean {
  const remainingMatches = matches.filter(match => !match.isPlayed);
  const maxPossiblePoints = team.points + (remainingMatches.filter(match => 
    match.homeTeam.id === team.id || match.awayTeam.id === team.id
  ).length * LEAGUE_CONSTANTS.POINTS.WIN);
  
  const currentLeaderPoints = allTeams[0].points;
  
  return maxPossiblePoints >= currentLeaderPoints;
}