import { Injectable, inject } from "@angular/core";
import { HttpClient } from "@angular/common/http";
import { map, Observable } from "rxjs";
import { environment } from '../../../../environments/environment';
import { ClassModel, CreateClassDto, UpdateClassDto } from "../models/class.model";

interface ClassApiRecord {
  id: string;
  code: string;
  name: string;
  department: string;
  academicYear: string;
}

interface ClassApiPayload {
  code: string;
  name: string;
  department: string;
  academicYear: string;
}

function fromApiRecord(record: ClassApiRecord): ClassModel {
  return {
    id: record.id,
    code: record.code,
    name: record.name,
    department: record.department,
    academicYear: record.academicYear,
  };
}

function toApiPayload(
  classItem: CreateClassDto | UpdateClassDto,
  fallbackCode: string,
): ClassApiPayload {
  return {
    code: classItem.code ?? fallbackCode,
    name: classItem.name,
    department: classItem.department,
    academicYear: classItem.academicYear,
  };
}

@Injectable({
    providedIn: 'root'
})
export class ClassService {
  private readonly http = inject(HttpClient);

  private readonly apiUrl = environment.classApiUrl;

  getAll(): Observable<ClassModel[]> {
    return this.http.get<ClassApiRecord[]>(this.apiUrl).pipe(
      map((records) => records.map(fromApiRecord))
    );
  }

  getById(id: string): Observable<ClassModel> {
    return this.http.get<ClassApiRecord>(
      `${this.apiUrl}/${encodeURIComponent(id)}`
    ).pipe(map(fromApiRecord));
  }

  create(data: CreateClassDto): Observable<ClassModel> {
    return this.http.post<ClassApiRecord>(
      this.apiUrl,
      toApiPayload(data, data.id)
    ).pipe(map(fromApiRecord));
  }

  update(
    id: string,
    data: UpdateClassDto
  ): Observable<ClassModel> {
    return this.http.put<ClassApiRecord>(
      `${this.apiUrl}/${encodeURIComponent(id)}`,
      toApiPayload(data, id)
    ).pipe(map(fromApiRecord));
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(
      `${this.apiUrl}/${encodeURIComponent(id)}`
    );
  }
}
