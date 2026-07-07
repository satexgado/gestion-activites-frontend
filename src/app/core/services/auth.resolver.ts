import { Injectable } from '@angular/core';
import { Resolve, ActivatedRouteSnapshot, RouterStateSnapshot, Router } from '@angular/router';
import { Observable, of } from 'rxjs';
import { AuthService } from '../services/auth.service';
import { map } from 'rxjs/operators';

@Injectable({ providedIn: 'root' })
export class AuthResolver implements Resolve<boolean> {
  constructor(private authService: AuthService, private router: Router) {}

  resolve(route: ActivatedRouteSnapshot, state: RouterStateSnapshot): Observable<boolean> {
    const returnUrl = route.queryParams['returnUrl'] || '/';
    if (this.authService.isLoggedIn) {
      return this.authService.getCurrentUser().pipe(
        map((user) => {
          if (user) {
            // Redirect before resolving
            this.router.navigateByUrl(returnUrl);
            return false;
          }
          return true;
        })
      );
    } else {
      return of(false);
    }
  }
}