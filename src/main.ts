/**
 * Ana uygulama başlatma dosyası - Angular standalone uygulaması
 * 
 * Bu dosya şu işlevleri yerine getirir:
 * - Uygulama bootstrap işlemi
 * - NgRx store konfigürasyonu
 * - PrimeNG UI kütüphanesi konfigürasyonu
 * - Router konfigürasyonu
 * - Development tools konfigürasyonu
 */

import { bootstrapApplication } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { provideStore } from '@ngrx/store';
import { provideEffects } from '@ngrx/effects';
import { provideStoreDevtools } from '@ngrx/store-devtools';
import { provideAnimations } from '@angular/platform-browser/animations';
import { providePrimeNG } from 'primeng/config';

import { AppComponent } from './app/app.component';
import { appRoutes } from './app/app.routes';
import { leagueReducer } from './app/store/league/league.reducer';
import { LeagueEffects } from './app/store/league/league.effects';

// Angular uygulamasını başlat
bootstrapApplication(AppComponent, {
  providers: [
    // Router konfigürasyonu
    provideRouter(appRoutes),
    // Animasyon desteği
    provideAnimations(),
    // PrimeNG UI kütüphanesi konfigürasyonu
    providePrimeNG({
      theme: {
        preset: 'aura' // Aura teması
      }
    }),
    // NgRx store konfigürasyonu
    provideStore({
      league: leagueReducer // Liga reducer'ı
    }),
    // NgRx effects konfigürasyonu
    provideEffects([LeagueEffects]),
    // NgRx DevTools konfigürasyonu (development için)
    provideStoreDevtools({
      maxAge: 25,        // Maksimum action sayısı
      logOnly: false,    // Production'da sadece log
      autoPause: true,   // Otomatik duraklatma
      trace: false,      // Trace devre dışı
      traceLimit: 75,    // Trace limiti
    })
  ]
}).catch(err => console.error(err));
