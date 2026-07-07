import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { ParticipantsListComponent } from './participants-list/participants-list.component';
import { ParticipantFormComponent } from './participant-form/participant-form.component';
import { ParticipantDetailComponent } from './participant-detail/participant-detail.component';
import { AuthGuard } from '../../core/guards/auth.guard';
import { RoleGuard } from '../../core/guards/role.guard';

const routes: Routes = [
  {
    path: '',
    component: ParticipantsListComponent,
    canActivate: [AuthGuard, RoleGuard],
    data: { expectedRoles: ['super_admin', 'admin_branche', 'formateur', 'evaluateur'] }
  },
  {
    path: 'new',
    component: ParticipantFormComponent,
    canActivate: [AuthGuard, RoleGuard],
    data: { expectedRoles: ['super_admin', 'admin_branche', 'formateur'] }
  },
  {
    path: ':id',
    component: ParticipantDetailComponent,
    canActivate: [AuthGuard]
  },
  {
    path: ':id/edit',
    component: ParticipantFormComponent,
    canActivate: [AuthGuard]
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class ParticipantsRoutingModule {}