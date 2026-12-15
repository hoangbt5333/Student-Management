import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { map, Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import type { Subject } from '../models/subject.model';

interface SubjectApiRecord {
  id: string;
  code: string;
  name: string;
  credits: number;
  teacherId: string | null;
}

interface SubjectApiPayload {
  code: string;
  name: string;
  credits: number;
  teacherId: string | null;
}

function fromApiRecord(record: SubjectApiRecord): Subject {
  return {
    id: record.id,
    code: record.code,
    name: record.name,
    credits: record.credits,
    teacherId: record.teacherId ?? undefined
  };
}

function toApiPayload(subject: Subject): SubjectApiPayload {
  return {
    code: subject.code ?? subject.id,
    name: subject.name,
    credits: subject.credits,
    teacherId: subject.teacherId?.trim() || null
  };
}

@Injectable({
  providedIn: 'root'
})
export class SubjectService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = environment.subjectApiUrl;

  getSubjects(): Observable<Subject[]> {
    return this.http.get<SubjectApiRecord[]>(this.apiUrl).pipe(
      map((records) => records.map(fromApiRecord))
    );
  }

  getSubject(id: string): Observable<Subject> {
    return this.http.get<SubjectApiRecord>(
      `${this.apiUrl}/${encodeURIComponent(id)}`
    ).pipe(map(fromApiRecord));
  }

  createSubject(subject: Subject): Observable<Subject> {
    return this.http.post<SubjectApiRecord>(
      this.apiUrl,
      toApiPayload(subject)
    ).pipe(map(fromApiRecord));
  }

  updateSubject(subject: Subject): Observable<Subject> {
    return this.http.put<SubjectApiRecord>(
      `${this.apiUrl}/${encodeURIComponent(subject.id)}`,
      toApiPayload(subject)
    ).pipe(map(fromApiRecord));
  }

  deleteSubject(id: string): Observable<void> {
    return this.http.delete<void>(
      `${this.apiUrl}/${encodeURIComponent(id)}`
    );
  }
}
