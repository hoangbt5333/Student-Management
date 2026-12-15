import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { map, Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import type { Teacher } from '../models/teacher.model';

interface TeacherApiRecord {
  id: string;
  code: string;
  name: string;
  email: string;
  department: string;
}

interface TeacherApiPayload {
  code: string;
  name: string;
  email: string;
  department: string;
}

function fromApiRecord(record: TeacherApiRecord): Teacher {
  return {
    id: record.id,
    code: record.code,
    name: record.name,
    email: record.email,
    department: record.department
  };
}

function toApiPayload(teacher: Teacher): TeacherApiPayload {
  return {
    code: teacher.code ?? teacher.id,
    name: teacher.name,
    email: teacher.email,
    department: teacher.department
  };
}

@Injectable({
  providedIn: 'root'
})
export class TeacherService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = environment.teacherApiUrl;

  getTeachers(): Observable<Teacher[]> {
    return this.http.get<TeacherApiRecord[]>(this.apiUrl).pipe(
      map((records) => records.map(fromApiRecord))
    );
  }

  getTeacher(id: string): Observable<Teacher> {
    return this.http.get<TeacherApiRecord>(
      `${this.apiUrl}/${encodeURIComponent(id)}`
    ).pipe(map(fromApiRecord));
  }

  createTeacher(teacher: Teacher): Observable<Teacher> {
    return this.http.post<TeacherApiRecord>(
      this.apiUrl,
      toApiPayload(teacher)
    ).pipe(map(fromApiRecord));
  }

  updateTeacher(teacher: Teacher): Observable<Teacher> {
    return this.http.put<TeacherApiRecord>(
      `${this.apiUrl}/${encodeURIComponent(teacher.id)}`,
      toApiPayload(teacher)
    ).pipe(map(fromApiRecord));
  }

  deleteTeacher(id: string): Observable<void> {
    return this.http.delete<void>(
      `${this.apiUrl}/${encodeURIComponent(id)}`
    );
  }
}
