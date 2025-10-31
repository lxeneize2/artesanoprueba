import { Component, ChangeDetectionStrategy, signal } from '@angular/core';
import { RouterOutlet, RouterLink, RouterLinkActive, Router, NavigationEnd, Event as RouterEvent } from '@angular/router';
import { filter } from 'rxjs/operators';
import { PlanningComponent } from './components/planning/planning.component';

interface NavLink {
  path: string;
  label: string;
}

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, PlanningComponent]
})
export class AppComponent {
  navLinks: NavLink[] = [
    { path: '/', label: 'Inicio' },
    { path: '/recipes', label: 'Recetas' },
    { path: '/materials', label: 'Materiales' },
    { path: '/history', label: 'Historial' },
    { path: '/clients', label: 'Clientes' },
  ];

  isHomePage = signal(true);
  isStorePage = signal(false);
  isMobileMenuOpen = signal(false);
  animationDirection = signal<'left' | 'right' | ''>('');

  private orderedRoutes = ['/', '/recipes', '/materials', '/history', '/clients', '/store'];
  private previousUrl = '/';

  constructor(private router: Router) {
    this.router.events.pipe(
      filter((event: RouterEvent): event is NavigationEnd => event instanceof NavigationEnd)
    ).subscribe((event: NavigationEnd) => {
      // Logic to determine if we are on the home page or store page
      this.isHomePage.set(event.urlAfterRedirects === '/');
      this.isStorePage.set(event.urlAfterRedirects === '/store');

      // Logic for animation direction
      const fromIndex = this.orderedRoutes.indexOf(this.previousUrl);
      const toIndex = this.orderedRoutes.indexOf(event.urlAfterRedirects);

      if (fromIndex !== -1 && toIndex !== -1) {
        if (toIndex > fromIndex) {
          this.animationDirection.set('right');
        } else if (toIndex < fromIndex) {
          this.animationDirection.set('left');
        } else {
          this.animationDirection.set('');
        }
      }

      this.previousUrl = event.urlAfterRedirects;

      // Close mobile menu on navigation
      this.isMobileMenuOpen.set(false);

      // Reset animation class after it runs so it can be re-triggered
      setTimeout(() => this.animationDirection.set(''), 500); 
    });
  }

  toggleMobileMenu(): void {
    this.isMobileMenuOpen.update(open => !open);
  }
}