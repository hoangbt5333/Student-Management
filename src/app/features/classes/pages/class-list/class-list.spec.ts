import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { By } from '@angular/platform-browser';
import { ClassList } from './class-list';
import { ClassService } from '../../services/class.service';
import { StudentService } from '../../../students/services/student.service';
import { ModalComponent } from '../../../../shared/components/modal/modal.component';
import { PaginationComponent } from '../../../../shared/components/pagination/pagination.component';
import { ClassForm } from '../../components/class-form/class-form';
import type { ClassModel } from '../../models/class.model';
import { AuthFacade } from '../../../../core/auth/facades/auth.facade';

describe('ClassList', () => {
  let component: ClassList;
  let fixture: ComponentFixture<ClassList>;

  const mockClass: ClassModel = {
    id: 'CLS001',
    code: 'CLS001',
    name: 'CNTT-K68-01',
    department: 'Công nghệ thông tin',
    academicYear: '2025-2026',
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ClassList],
      providers: [
        provideRouter([]),
        {
          provide: ClassService,
          useValue: {
            getAll: () => of([mockClass]),
          },
        },
        {
          provide: StudentService,
          useValue: {
            getStudents: () => of([]),
          },
        },
        {
          provide: AuthFacade,
          useValue: {
            can: () => true,
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ClassList);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should not display modal initially', () => {
    fixture.detectChanges();
    expect(fixture.debugElement.query(By.directive(ModalComponent))).toBeNull();
  });

  it('should render pagination component', () => {
    fixture.detectChanges();
    const paginationDe = fixture.debugElement.query(By.directive(PaginationComponent));
    expect(paginationDe).not.toBeNull();
  });

  it('should delegate page and pageSize changes to facade', () => {
    const setPageSpy = vi.spyOn(component.facade, 'setPage');
    const setPageSizeSpy = vi.spyOn(component.facade, 'setPageSize');

    component.onPageChange(2);
    expect(setPageSpy).toHaveBeenCalledWith(2);

    component.onPageSizeChange(10);
    expect(setPageSizeSpy).toHaveBeenCalledWith(10);
  });

  it('should show modal with add class title when openAddForm is called', () => {
    component.openAddForm();
    fixture.detectChanges();

    const modalDe = fixture.debugElement.query(By.directive(ModalComponent));
    expect(modalDe).not.toBeNull();
    const modalComp = modalDe.componentInstance as ModalComponent;
    expect(modalComp.title()).toBe('Thêm lớp học mới');
    expect(fixture.debugElement.query(By.directive(ClassForm))).not.toBeNull();
  });

  it('should show modal with edit class title and data when openEditForm is called', () => {
    const mockClass: ClassModel = {
      id: 'CLS001',
      code: 'CLS001',
      name: 'CNTT-K68-01',
      department: 'Công nghệ thông tin',
      academicYear: '2025-2026',
    };

    component.openEditForm(mockClass);
    fixture.detectChanges();

    const modalDe = fixture.debugElement.query(By.directive(ModalComponent));
    expect(modalDe).not.toBeNull();
    const modalComp = modalDe.componentInstance as ModalComponent;
    expect(modalComp.title()).toBe('Cập nhật lớp học');
    expect(component.editingClass()).toEqual(mockClass);
  });

  it('should close modal when closeForm is called', () => {
    component.openAddForm();
    fixture.detectChanges();
    expect(fixture.debugElement.query(By.directive(ModalComponent))).not.toBeNull();

    component.closeForm();
    fixture.detectChanges();
    expect(fixture.debugElement.query(By.directive(ModalComponent))).toBeNull();
    expect(component.editingClass()).toBeNull();
  });
  it('debounces search input by 300ms before calling facade.setSearchTerm', () => {
    vi.useFakeTimers();
    try {
      const setSearchTermSpy = vi.spyOn(component.facade, 'setSearchTerm');
      component.searchControl.setValue('CNTT');
      expect(setSearchTermSpy).not.toHaveBeenCalled();

      vi.advanceTimersByTime(299);
      expect(setSearchTermSpy).not.toHaveBeenCalled();

      vi.advanceTimersByTime(1);
      expect(setSearchTermSpy).toHaveBeenCalledWith('CNTT');
    } finally {
      vi.useRealTimers();
    }
  });

  it('warns and blocks closing form when form has unsaved changes and user cancels confirm', () => {
    component.openAddForm();
    fixture.detectChanges();

    const formComp = fixture.debugElement.query(By.directive(ClassForm))
      .componentInstance as ClassForm;
    formComp.form.controls.name.setValue('New Class Name');
    formComp.form.markAsDirty();
    fixture.detectChanges();

    const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(false);

    component.closeForm();
    fixture.detectChanges();

    expect(confirmSpy).toHaveBeenCalled();
    expect(component.showForm()).toBe(true);
  });

  it('allows closing form when form has unsaved changes and user confirms', () => {
    component.openAddForm();
    fixture.detectChanges();

    const formComp = fixture.debugElement.query(By.directive(ClassForm))
      .componentInstance as ClassForm;
    formComp.form.controls.name.setValue('New Class Name');
    formComp.form.markAsDirty();
    fixture.detectChanges();

    const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(true);

    component.closeForm();
    fixture.detectChanges();

    expect(confirmSpy).toHaveBeenCalled();
    expect(component.showForm()).toBe(false);
  });
  it('should render icon action buttons for detail, edit, and delete with svg and aria-labels', () => {
    const viewDetailBtn = fixture.debugElement.query(By.css('.btn-view-detail'));
    const editBtn = fixture.debugElement.query(By.css('.btn-edit-class'));
    const deleteBtn = fixture.debugElement.query(By.css('.btn-delete-class'));

    expect(viewDetailBtn).toBeTruthy();
    expect(editBtn).toBeTruthy();
    expect(deleteBtn).toBeTruthy();

    expect(viewDetailBtn.nativeElement.getAttribute('href')).toBe('/classes/CLS001');
    expect(viewDetailBtn.nativeElement.getAttribute('aria-label')).toContain('CNTT-K68-01');
    expect(editBtn.nativeElement.getAttribute('aria-label')).toContain('CNTT-K68-01');
    expect(deleteBtn.nativeElement.getAttribute('aria-label')).toContain('CNTT-K68-01');

    expect(viewDetailBtn.query(By.css('svg.action-icon'))).toBeTruthy();
    expect(editBtn.query(By.css('svg.action-icon'))).toBeTruthy();
    expect(deleteBtn.query(By.css('svg.action-icon'))).toBeTruthy();
  });

  it('should trigger openEditForm when edit icon button is clicked', () => {
    const openEditSpy = vi.spyOn(component, 'openEditForm');
    const editBtn = fixture.debugElement.query(By.css('.btn-edit-class'));
    editBtn.nativeElement.click();

    expect(openEditSpy).toHaveBeenCalled();
  });

  it('should trigger onDelete when delete icon button is clicked', () => {
    const deleteSpy = vi.spyOn(component, 'onDelete').mockImplementation(() => {});
    const deleteBtn = fixture.debugElement.query(By.css('.btn-delete-class'));
    deleteBtn.nativeElement.click();

    expect(deleteSpy).toHaveBeenCalled();
  });

  it('should only render view-detail button and hide edit/delete buttons when manage-classes is denied', async () => {
    TestBed.resetTestingModule();
    await TestBed.configureTestingModule({
      imports: [ClassList],
      providers: [
        provideRouter([]),
        {
          provide: ClassService,
          useValue: {
            getAll: () => of([mockClass]),
          },
        },
        {
          provide: StudentService,
          useValue: {
            getStudents: () => of([]),
          },
        },
        {
          provide: AuthFacade,
          useValue: {
            can: (perm: string) => perm !== 'manage-classes',
          },
        },
      ],
    }).compileComponents();

    const unauthFixture = TestBed.createComponent(ClassList);
    unauthFixture.detectChanges();
    await unauthFixture.whenStable();

    expect(unauthFixture.debugElement.query(By.css('.btn-view-detail'))).toBeTruthy();
    expect(unauthFixture.debugElement.query(By.css('.btn-edit-class'))).toBeNull();
    expect(unauthFixture.debugElement.query(By.css('.btn-delete-class'))).toBeNull();
  });

  it('should display duplicate code error inside the modal when saving fails', () => {
    component.openAddForm();
    component.onSave({ classItem: { ...mockClass }, mode: 'add' });
    fixture.detectChanges();

    const modalDe = fixture.debugElement.query(By.directive(ModalComponent));
    expect(modalDe).not.toBeNull();

    const modalError = modalDe.query(By.css('.error-banner'));
    expect(modalError).not.toBeNull();
    expect(modalError.nativeElement.textContent).toContain('Mã lớp "CLS001" đã tồn tại.');
    expect(fixture.debugElement.queryAll(By.css('.error-banner')).length).toBe(1);
  });

  it('should sort by class code when clicking Mã lớp header and not have sort button on Tên lớp', () => {
    const sortButtons = fixture.debugElement.queryAll(By.css('th .sort-button'));
    expect(sortButtons.length).toBe(1);
    expect(sortButtons[0].nativeElement.textContent).toContain('Mã lớp');
    expect(sortButtons[0].nativeElement.textContent).toContain('↑');

    const headers = fixture.debugElement.queryAll(By.css('thead th'));
    const nameHeader = headers.find((h) => h.nativeElement.textContent.includes('Tên lớp'));
    expect(nameHeader).toBeTruthy();
    expect(nameHeader?.query(By.css('.sort-button'))).toBeNull();

    sortButtons[0].nativeElement.click();
    fixture.detectChanges();
    expect(component.facade.sortBy()).toBe('code');
    expect(component.facade.sortDirection()).toBe('desc');
    expect(sortButtons[0].nativeElement.textContent).toContain('↓');

    sortButtons[0].nativeElement.click();
    fixture.detectChanges();
    expect(component.facade.sortDirection()).toBe('asc');
    expect(sortButtons[0].nativeElement.textContent).toContain('↑');
  });
});
