import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { environment } from '../../../../environments/environment';
import { GradeService } from './grade.service';
import type { Grade } from '../models/grade.model';

describe('GradeService', () => {
  let service: GradeService;
  let httpMock: HttpTestingController;

  const grade: Grade = {
    id: '1',
    studentId: '42',
    subjectId: 'MH001',
    score: 8.5
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()]
    });

    service = TestBed.inject(GradeService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('loads grades from Spring', () => {
    let result: Grade[] | undefined;

    service.getGrades().subscribe((grades) => {
      result = grades;
    });

    const request = httpMock.expectOne(environment.gradeApiUrl);
    expect(request.request.method).toBe('GET');
    request.flush([grade]);

    expect(result).toEqual([grade]);
  });

  it('creates a grade using the numeric student ID and no frontend ID', () => {
    service.createGrade({
      studentId: grade.studentId,
      subjectId: grade.subjectId,
      score: grade.score
    }).subscribe();

    const request = httpMock.expectOne(environment.gradeApiUrl);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({
      studentId: 42,
      subjectId: 'MH001',
      score: 8.5
    });
    request.flush(grade);
  });

  it('updates a grade by ID without sending ID in the payload', () => {
    service.updateGrade(grade).subscribe();

    const request = httpMock.expectOne(`${environment.gradeApiUrl}/1`);
    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual({
      studentId: 42,
      subjectId: 'MH001',
      score: 8.5
    });
    request.flush(grade);
  });

  it('rejects a non-numeric student ID before making a request', () => {
    expect(() => service.createGrade({
      studentId: 'SV001',
      subjectId: 'MH001',
      score: 8.5
    })).toThrow(RangeError);
  });
});
