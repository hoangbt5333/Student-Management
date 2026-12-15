import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import type { Grade } from '../models/grade.model';

interface GradeApiPayload {
  studentId: number;
  subjectId: string;
  score: number;
}

function toApiPayload(
  grade: Pick<Grade, 'studentId' | 'subjectId' | 'score'>
): GradeApiPayload {
  const studentId = Number(grade.studentId);
  if (!Number.isSafeInteger(studentId) || studentId < 1) {
    throw new RangeError('Student ID must be a positive safe integer.');
  }

  return {
    studentId,
    subjectId: grade.subjectId,
    score: grade.score
  };
}

@Injectable({
  providedIn: 'root'
})
export class GradeService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = environment.gradeApiUrl;

  getGrades(): Observable<Grade[]> {
    return this.http.get<Grade[]>(this.apiUrl);
  }

  createGrade(grade: Omit<Grade, 'id'>): Observable<Grade> {
    return this.http.post<Grade>(this.apiUrl, toApiPayload(grade));
  }

  updateGrade(grade: Grade): Observable<Grade> {
    return this.http.put<Grade>(
      `${this.apiUrl}/${encodeURIComponent(grade.id)}`,
      toApiPayload(grade)
    );
  }
}
