import { Component, HostListener, OnInit } from '@angular/core';
import { User } from '../../../core/models/user.model';
import { AuthService } from '../../../core/services/auth.service';
import { Router } from '@angular/router';

@Component({
  standalone: false,
  selector: 'app-sidebar',
  templateUrl: './sidebar.component.html',
  styleUrls: ['./sidebar.component.css']
})
export class SidebarComponent implements OnInit {
  isSidebarOpen = false;    // pour mobile (menu ouvert/fermé)
  isMobile = false;         // détection de la largeur d'écran
  currentUser: User | null = null;

  constructor(
    private authService: AuthService,
    private router: Router
  ) {}
  
  ngOnInit(): void {
    this.checkScreenWidth();
    this.authService.currentUser$.subscribe(user => {
      this.currentUser = user;
    });
  }

  // Détecter le redimensionnement de la fenêtre
  @HostListener('window:resize')
  onResize() {
    this.checkScreenWidth();
  }

  checkScreenWidth() {
    this.isMobile = window.innerWidth <= 768;
    if (!this.isMobile) {
      this.isSidebarOpen = false; // refermer automatiquement en mode desktop
    }
  }

  toggleSidebar() {
    if (this.isMobile) {
      this.isSidebarOpen = !this.isSidebarOpen;
    }
  }

  closeSidebar() {
    if (this.isMobile) {
      this.isSidebarOpen = false;
    }
  }

   logout() {
    this.authService.logout();
    this.router.navigate(['/login']);
    this.closeSidebar();
  }
}