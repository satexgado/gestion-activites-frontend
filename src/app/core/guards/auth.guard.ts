import { Injectable } from '@angular/core';
import { CanActivate, ActivatedRouteSnapshot, RouterStateSnapshot, Router } from '@angular/router';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { AuthService } from '../services/auth.service';
import { AppUserRole } from '../models/auth/user-role.enum';

@Injectable({
  providedIn: 'root'
})
export class AuthGuard implements CanActivate {
  constructor(private authService: AuthService, private router: Router) {}

  canActivate(route: ActivatedRouteSnapshot, state: RouterStateSnapshot): Observable<boolean> {
    return this.authService.bootstrapSession().pipe(
      map(() => {
        const user = this.authService.currentUser;
        if (user) {
          // A password set by an administrator is temporary: until its owner picks their own, only the
          // profile screen (and sign-out) is reachable from the UI.
          if (user.mustChangePassword) {
            const profileUrl = this.authService.hasRole(AppUserRole.Client) ? '/portal/profil' : '/profile';
            if (!state.url.startsWith(profileUrl)) {
              this.router.navigateByUrl(profileUrl);
              return false;
            }
          }
          return true;
        }
        this.router.navigate(['/login'], { queryParams: { returnUrl: state.url } });
        return false;
      })
    );
  }
}
