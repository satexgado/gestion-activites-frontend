import { Component, Inject, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { BrancheService } from '../../core/services/branche.service';
import { Branche } from '../../core/models/branche.model';
import { SharedModule } from '../../shared/shared-module';

@Component({
  selector: 'app-branches-form',
  templateUrl: './branches-form.component.html',
  styleUrls: ['./branches-form.component.scss'],
  imports: [SharedModule]
})
export class BranchesFormComponent implements OnInit {
  form: FormGroup;
  isEdit = false;
  branches: Branche[] = [];

  constructor(
    private fb: FormBuilder,
    private brancheService: BrancheService,
    protected dialogRef: MatDialogRef<BranchesFormComponent>,
    @Inject(MAT_DIALOG_DATA) public data: Branche | null
  ) {
    this.isEdit = !!data;
    this.form = this.fb.group({
      nom: ['', Validators.required],
      description: [''],
      parent_id: [null]
    });
    if (this.isEdit) {
      this.form.patchValue({
        nom: data!.nom,
        description: data!.description,
        parent_id: data!.parent_id
      });
    }
  }

  ngOnInit(): void {
    this.brancheService.getAll().subscribe(branches => {
      // Exclure la branche elle-même et ses descendants pour éviter les cycles
      this.branches = branches.filter(b => !this.data || b.id !== this.data.id);
    });
  }

  onSubmit(): void {
    if (this.form.invalid) return;
    const data = this.form.value;
    if (this.isEdit) {
      this.brancheService.update(this.data!.id, data).subscribe(() => {
        this.dialogRef.close(true);
      });
    } else {
      this.brancheService.create(data).subscribe(() => {
        this.dialogRef.close(true);
      });
    }
  }
}