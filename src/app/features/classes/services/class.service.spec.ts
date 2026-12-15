import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { ClassService } from './class.service';
import type { ClassModel } from '../models/class.model';

describe('ClassService', () => {
  let service: ClassService;
  let httpMock: HttpTestingController;

  const classItem: ClassModel = {
    id: 'CLS001',
    code: 'CLS001',
    name: 'CNTT-K68-01',
    department: 'Công nghệ thông tin',
    academicYear: '2025-2026',
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });

    service = TestBed.inject(ClassService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('loads records from Spring and maps the class fields', () => {
    let result: ClassModel[] | undefined;

    service.getAll().subscribe((classes) => {
      result = classes;
    });

    httpMock.expectOne('http://localhost:8080/api/classes').flush([classItem]);

    expect(result).toEqual([classItem]);
  });

  it('creates a class without sending the frontend-only id field', () => {
    service.create(classItem).subscribe();

    const request = httpMock.expectOne('http://localhost:8080/api/classes');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({
      code: 'CLS001',
      name: 'CNTT-K68-01',
      department: 'Công nghệ thông tin',
      academicYear: '2025-2026',
    });
    request.flush(classItem);
  });

  it('updates a class with PUT and deletes by its class code', () => {
    service.update('CLS001', classItem).subscribe();
    const updateRequest = httpMock.expectOne('http://localhost:8080/api/classes/CLS001');
    expect(updateRequest.request.method).toBe('PUT');
    updateRequest.flush(classItem);

    service.delete('CLS001').subscribe();
    const deleteRequest = httpMock.expectOne('http://localhost:8080/api/classes/CLS001');
    expect(deleteRequest.request.method).toBe('DELETE');
    deleteRequest.flush(null);
  });
});
