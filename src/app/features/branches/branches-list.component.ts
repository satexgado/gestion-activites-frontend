import { ChangeDetectionStrategy, ChangeDetectorRef, Component, OnInit, ViewChild } from '@angular/core';
import { MatTableDataSource } from '@angular/material/table';
import { MatPaginator } from '@angular/material/paginator';
import { MatSort } from '@angular/material/sort';
import { MatDialog } from '@angular/material/dialog';
import { BranchesFormComponent } from './branches-form.component';
import { MatSnackBar } from '@angular/material/snack-bar';
import { BrancheService } from '../../core/services/branche.service';
import { Branche } from '../../core/models/branche.model';
import { SharedModule } from '../../shared/shared-module';
import { BehaviorSubject } from 'rxjs';

@Component({
  selector: 'app-branches-list',
  templateUrl: './branches-list.component.html',
  styleUrls: ['./branches-list.component.scss'],
  imports: [SharedModule],
  changeDetection: ChangeDetectionStrategy.Default // 👈 repasse en mode classique
})
export class BranchesListComponent implements OnInit {
  displayedColumns: string[] = ['id', 'nom', 'description', 'parent', 'actions'];
  dataSource = new MatTableDataSource<Branche>();
  loadingSubject = new BehaviorSubject<boolean>(true);

  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort) sort!: MatSort;

  constructor(
    private brancheService: BrancheService,
    private dialog: MatDialog,
    private snackBar: MatSnackBar,
    private cdRef: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.loadBranches();
  }

  ngAfterViewInit() {
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;
  }

  loadBranches(): void {
    this.loadingSubject.next(true);
    this.brancheService.getAll().subscribe({
      next: (data) => {
        console.log(data);
        this.dataSource.data = data;
        this.loadingSubject.next(false);

      },
      error: () => this.loadingSubject.next(false)
    });
  }

  applyFilter(event: Event): void {
    const filterValue = (event.target as HTMLInputElement).value;
    this.dataSource.filter = filterValue.trim().toLowerCase();
  }

  openForm(branche?: Branche): void {
    const dialogRef = this.dialog.open(BranchesFormComponent, {
      width: '500px',
      data: branche || null
    });
    dialogRef.afterClosed().subscribe(result => {
      if (result) this.loadBranches();
    });
  }

  deleteBranche(id: number): void {
    if (confirm('Supprimer cette branche ?')) {
      this.brancheService.delete(id).subscribe({
        next: () => {
          this.snackBar.open('Branche supprimée', 'Fermer', { duration: 3000 });
          this.loadBranches();
        },
        error: (err) => {
          this.snackBar.open('Erreur lors de la suppression', 'Fermer', { duration: 3000 });
        }
      });
    }
  }
}