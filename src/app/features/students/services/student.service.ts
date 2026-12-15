import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import type { Student } from '../models/student.model';
import { environment } from '../../../../environments/environment';

interface StudentApiRecord {
  id: number;
  studentCode: string;
  fullName: string;
  email: string | null;
  phone: string | null;
  dateOfBirth: string | null;
  classId: string | null;
  className?: string | null;
  faculty: string | null;
}

interface StudentApiPayload {
  studentCode: string;
  fullName: string;
  email: string;
  phone: string;
  dateOfBirth: string | null;
  classId: string | null;
  faculty: string | null;
}

function fromApiRecord(record: StudentApiRecord): Student {
  return {
    id: String(record.id),
    code: record.studentCode,
    name: record.fullName,
    email: record.email ?? '',
    phone: record.phone ?? '',
    dateOfBirth: record.dateOfBirth ?? '',
    classId: record.classId ?? '',
    className: record.className ?? '',
    faculty: record.faculty ?? ''
  };
}

function toApiPayload(student: Student): StudentApiPayload {
  return {
    studentCode: (student.code ?? student.id).trim(),
    fullName: student.name,
    email: student.email,
    phone: student.phone,
    dateOfBirth: student.dateOfBirth?.trim() || null,
    classId: student.classId ?? null,
    faculty: student.faculty ?? null
  };
}

@Injectable({
  providedIn: 'root'
})
export class StudentService {
  private readonly http = inject(HttpClient);

  private readonly apiUrl = environment.studentApiUrl;

  getStudents(): Observable<Student[]> {
    return this.http.get<StudentApiRecord[]>(this.apiUrl).pipe(
      map((records) => records.map(fromApiRecord))
    );
  }

  addStudent(student: Student): Observable<Student> {
    return this.http.post<StudentApiRecord>(
      this.apiUrl,
      toApiPayload(student)
    ).pipe(map(fromApiRecord));
  }

  updateStudent(student: Student): Observable<Student> {
    return this.http.put<StudentApiRecord>(
      `${this.apiUrl}/${encodeURIComponent(student.id)}`,
      toApiPayload(student)
    ).pipe(map(fromApiRecord));
  }

  deleteStudent(id: string): Observable<void> {
    return this.http.delete<void>(
      `${this.apiUrl}/${encodeURIComponent(id)}`
    );
  }
}
