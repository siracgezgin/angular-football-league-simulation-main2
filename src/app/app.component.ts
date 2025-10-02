/**
 * Ana uygulama komponenti - Uygulamanın giriş noktası
 * 
 * Bu komponent şu işlevleri yerine getirir:
 * - Uygulama başlatma
 * - Liga otomatik başlatma
 * - Router outlet yönetimi
 */

import { Component, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterOutlet } from '@angular/router';
import { Store } from '@ngrx/store';
import { initializeLeague } from './store/league/league.actions';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, RouterOutlet]
})
export class AppComponent implements OnInit {
  /** Uygulama başlığı */
  title = 'Futbol Ligi Simülasyonu';

  constructor(private store: Store) {}

  /**
   * Component başlatma - Uygulama açılırken ligayı otomatik başlatır
   */
  ngOnInit() {
    // Uygulama açılırken ligayı başlat
    this.store.dispatch(initializeLeague());
  }
}