import { ComponentFixture, TestBed } from '@angular/core/testing';

import { BranchesFormComponent } from './branches-form.component';

describe('BranchesForm', () => {
  let component: BranchesFormComponent;
  let fixture: ComponentFixture<BranchesFormComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BranchesFormComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(BranchesFormComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
