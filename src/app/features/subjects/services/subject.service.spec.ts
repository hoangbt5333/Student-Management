import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { environment } from '../../../../environments/environment';
import { SubjectService } from './subject.service';
import type { Subject } from '../models/subject.model';

describe('SubjectService', () => {
  let service: SubjectService;
  let httpMock: HttpTestingController;

  const subject: Subject = {
    id: 'MH001',
    code: 'MH001',
    name: 'Lập trình Web',
    credits: 3,
    teacherId: 'GV001'
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()]
    });

    service = TestBed.inject(SubjectService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('loads subjects from Spring and maps unassigned teachers', () => {
    let result: Subject[] | undefined;

    service.getSubjects().subscribe((subjects) => {
      result = subjects;
    });

    httpMock.expectOne(environment.subjectApiUrl).flush([
      subject,
      { ...subject, id: 'MH002', code: 'MH002', teacherId: null }
    ]);

    expect(result).toEqual([
      subject,
      { ...subject, id: 'MH002', code: 'MH002', teacherId: undefined }
    ]);
  });

  it('creates a subject without the frontend id and normalizes an empty teacher', () => {
    service.createSubject({
      id: 'MH001',
      name: 'Lập trình Web',
      credits: 3,
      teacherId: ''
    }).subscribe();

    const request = httpMock.expectOne(environment.subjectApiUrl);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({
      code: 'MH001',
      name: 'Lập trình Web',
      credits: 3,
      teacherId: null
    });
    request.flush(subject);
  });

  it('updates and deletes a subject by code', () => {
    service.updateSubject(subject).subscribe();
    const updateRequest = httpMock.expectOne(
      `${environment.subjectApiUrl}/MH001`
    );
    expect(updateRequest.request.method).toBe('PUT');
    expect(updateRequest.request.body).toEqual({
      code: 'MH001',
      name: 'Lập trình Web',
      credits: 3,
      teacherId: 'GV001'
    });
    updateRequest.flush(subject);

    service.deleteSubject('MH001').subscribe();
    const deleteRequest = httpMock.expectOne(
      `${environment.subjectApiUrl}/MH001`
    );
    expect(deleteRequest.request.method).toBe('DELETE');
    deleteRequest.flush(null);
  });
});
