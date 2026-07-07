import { Component, OnInit, ViewChild } from '@angular/core';
import { MatTableDataSource } from '@angular/material/table';
import { MatPaginator } from '@angular/material/paginator';
import { MatSort } from '@angular/material/sort';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router } from '@angular/router';
import { FormBuilder, FormGroup } from '@angular/forms';
import { debounceTime } from 'rxjs/operators';
import { ParticipantService } from '../../../core/services/participant.service';
import { BrancheService } from '../../../core/services/branche.service';
// import { ConfirmDialogComponent } from '../../../shared/components/confirm-dialog/confirm-dialog.component';
import { SharedModule } from '../../../shared/shared-module';
import { Participant } from '../../../core/models/participant.model';

@Component({
  selector: 'app-participants-list',
  templateUrl: './participants-list.component.html',
  styleUrls: ['./participants-list.component.scss'],
  imports: [SharedModule]
})
export class ParticipantsListComponent implements OnInit {
  displayedColumns: string[] = ['nom', 'prenom', 'sexe', 'tranche_age', 'email', 'organisation', 'actions'];
  dataSource = new MatTableDataSource<Participant>();
  loading = true;
  total = 0;
  filterForm: FormGroup;
  branches: any[] = [];

  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort) sort!: MatSort;

  constructor(
    private participantService: ParticipantService,
    private brancheService: BrancheService,
    private dialog: MatDialog,
    private snackBar: MatSnackBar,
    private router: Router,
    private fb: FormBuilder
  ) {
    this.filterForm = this.fb.group({
      search: [''],
      branche_id: [null],
      sexe: [null],
      tranche_age: [null],
      per_page: [15]
    });
  }

  ngOnInit(): void {
    this.loadBranches();
    this.loadParticipants();

    this.filterForm.valueChanges.pipe(debounceTime(300)).subscribe(() => {
      this.paginator.pageIndex = 0;
      this.loadParticipants();
    });
  }

  loadBranches(): void {
    this.brancheService.getAll().subscribe(data => {
      this.branches = data;
    });
  }

  loadParticipants(): void {
    this.loading = true;
    const params = {
      ...this.filterForm.value,
      page: this.paginator?.pageIndex ? this.paginator.pageIndex + 1 : 1
    };
    this.participantService.getAll(params).subscribe({
      next: (response) => {
        this.dataSource.data = response.data;
        this.total = response.meta.total;
        this.loading = false;
        this.dataSource.sort = this.sort;
      },
      error: () => this.loading = false
    });
  }

  applyFilter(): void {
    this.paginator.pageIndex = 0;
    this.loadParticipants();
  }

  resetFilter(): void {
    this.filterForm.reset({
      search: '',
      branche_id: null,
      sexe: null,
      tranche_age: null,
      per_page: 15
    });
  }

  deleteParticipant(id: number, nom: string, prenom: string): void {
    // const dialogRef = this.dialog.open(ConfirmDialogComponent, {
    //   data: {
    //     title: 'Confirmation',
    //     message: `Voulez-vous vraiment supprimer le participant ${prenom} ${nom} ?`
    //   }
    // });

    // `dialogRef.afterClosed().subscribe(result => {
    //   if (result) {
    //     this.participantService.delete(id).subscribe({
    //       next: () => {
    //         this.snackBar.open('Participant supprimé avec succès', 'Fermer', { duration: 3000 });
    //         this.loadParticipants();
    //       }
    //     });
    //   }
    // });`
  }

  onPageChange(): void {
    this.loadParticipants();
  }
}