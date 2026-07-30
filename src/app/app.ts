import { Component, signal } from '@angular/core';
import { NavigationCancel, NavigationEnd, NavigationError, NavigationStart, Router, RouterOutlet } from '@angular/router';
import { BehaviorSubject } from 'rxjs';
import { SharedModule } from './shared/shared-module';
import { ConfirmDialogComponent } from './shared/ui/confirm-dialog/confirm-dialog.component';
import { UndoToastComponent } from './shared/ui/undo-toast/undo-toast.component';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, SharedModule, ConfirmDialogComponent, UndoToastComponent],
  templateUrl: './app.html',
  styleUrl: './app.scss'
})
export class App {
  protected readonly title = signal('gestion-activites-frontend');

  constructor(private router: Router) {}

  ngOnInit() {
    this.router.events.subscribe(event => {
      if (event instanceof NavigationStart) {
        this.show();
      }
      else if (event instanceof NavigationEnd ||
               event instanceof NavigationCancel ||
               event instanceof NavigationError) {
        this.hide();
      }
    });
  }

  private loadingSubject = new BehaviorSubject<boolean>(false);
  public loading$ = this.loadingSubject.asObservable();

  show() {
    this.loadingSubject.next(true);
  }

  hide() {
    this.loadingSubject.next(false);
  }
}
