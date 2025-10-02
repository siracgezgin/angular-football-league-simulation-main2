/**
 * Uygulama route tanımları - Angular routing konfigürasyonu
 */

import { Routes } from '@angular/router';
import { LeagueDashboardComponent } from './league/league-dashboard/league-dashboard.component';

/** Ana route tanımları */
export const appRoutes: Routes = [
  {
    path: '', // Ana sayfa
    component: LeagueDashboardComponent
  },
  {
    path: '**', // Tüm diğer route'lar
    redirectTo: '' // Ana sayfaya yönlendir
  }
];
