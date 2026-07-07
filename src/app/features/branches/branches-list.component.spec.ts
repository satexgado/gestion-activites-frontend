import { ComponentFixture, TestBed } from '@angular/core/testing';

import { BranchesListComponent } from './branches-list.component';

describe('BranchesListComponent', () => {
  let component: BranchesListComponent;
  let fixture: ComponentFixture<BranchesListComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BranchesListComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(BranchesListComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
