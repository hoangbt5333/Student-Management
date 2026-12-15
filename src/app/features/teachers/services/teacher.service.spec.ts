import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { environment } from '../../../../environments/environment';
import { TeacherService } from './teacher.service';
import type { Teacher } from '../models/teacher.model';

describe('TeacherService', () => {
  let service: TeacherService;
  let httpMock: HttpTestingController;

  const teacher: Teacher = {
    id: 'GV001',
    code: 'GV001',
    name: 'Nguyễn Minh An',
    email: 'minhan@university.edu.vn',
    department: 'Công nghệ thông tin'
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()]
    });

    service = TestBed.inject(TeacherService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('loads teachers from Spring and maps the returned records', () => {
    let result: Teacher[] | undefined;

    service.getTeachers().subscribe((teachers) => {
      result = teachers;
    });

    httpMock.expectOne(environment.teacherApiUrl).flush([teacher]);

    expect(result).toEqual([teacher]);
  });

  it('creates a teacher without sending the frontend-only id field', () => {
    service.createTeacher(teacher).subscribe();

    const request = httpMock.expectOne(environment.teacherApiUrl);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({
      code: 'GV001',
      name: 'Nguyễn Minh An',
      email: 'minhan@university.edu.vn',
      department: 'Công nghệ thông tin'
    });
    request.flush(teacher);
  });

  it('updates and deletes a teacher by code', () => {
    service.updateTeacher(teacher).subscribe();
    const updateRequest = httpMock.expectOne(
      `${environment.teacherApiUrl}/GV001`
    );
    expect(updateRequest.request.method).toBe('PUT');
    expect(updateRequest.request.body).toEqual({
      code: 'GV001',
      name: 'Nguyễn Minh An',
      email: 'minhan@university.edu.vn',
      department: 'Công nghệ thông tin'
    });
    updateRequest.flush(teacher);

    service.deleteTeacher('GV001').subscribe();
    const deleteRequest = httpMock.expectOne(
      `${environment.teacherApiUrl}/GV001`
    );
    expect(deleteRequest.request.method).toBe('DELETE');
    deleteRequest.flush(null);
  });
});
