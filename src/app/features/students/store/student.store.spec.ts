import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing';

import { StudentStore } from './student.store';
import { ClassStore } from '../../classes/store/class.store';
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

function getApiId(student: Student, index: number): number {
  const parsedId = Number(student.id);
  return Number.isInteger(parsedId) && parsedId > 0 ? parsedId : index + 1;
}

function toApiRecord(student: Student, index: number): StudentApiRecord {
  return {
    id: getApiId(student, index),
    studentCode: student.code ?? student.id,
    fullName: student.name,
    email: student.email || null,
    phone: student.phone || null,
    dateOfBirth: student.dateOfBirth || null,
    classId: student.classId || null,
    className: student.className || null,
    faculty: student.faculty || null
  };
}

function toApiRecords(students: Student[]): StudentApiRecord[] {
  return students.map(toApiRecord);
}

function toFrontendStudents(students: Student[]): Student[] {
  return students.map((student, index) => ({
    id: String(getApiId(student, index)),
    code: student.code ?? student.id,
    name: student.name,
    email: student.email ?? '',
    phone: student.phone ?? '',
    dateOfBirth: student.dateOfBirth ?? '',
    classId: student.classId ?? '',
    className: student.className ?? '',
    faculty: student.faculty ?? ''
  }));
}

describe('StudentStore', () => {
  let store: InstanceType<typeof StudentStore>;
  let httpMock: HttpTestingController;
  const studentApiUrl = environment.studentApiUrl;
  const classApiUrl = environment.classApiUrl;

  const mockStudents: Student[] = [
    {
      id: '1',
      code: 'SV001',
      name: 'Nguyen Van A',
      email: 'a@example.com',
      phone: '0900000001'
    },
    {
      id: '2',
      code: 'SV002',
      name: 'Tran Thi B',
      email: 'b@example.com',
      phone: '0900000002'
    }
  ];

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        StudentStore
      ]
    });

    store = TestBed.inject(StudentStore);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should load students successfully', () => {
    store.loadStudents();

    const request = httpMock.expectOne(studentApiUrl);

    expect(request.request.method).toBe('GET');

    request.flush(toApiRecords(mockStudents));

    expect(store.students()).toEqual(toFrontendStudents(mockStudents));
    expect(store.loading()).toBe(false);
    expect(store.errorMessage()).toBe('');
  });

  it('should handle load students error', () => {
    store.loadStudents();

    const request = httpMock.expectOne(studentApiUrl);

    request.flush('Server error', {
      status: 500,
      statusText: 'Internal Server Error'
    });

    expect(store.loading()).toBe(false);
    expect(store.errorMessage()).toBe(
      'Không thể tải danh sách sinh viên.'
    );
  });

  it('should add a student and reload the list', () => {
    const newStudent: Student = {
      id: 'SV003',
      name: 'Le Van C',
      email: 'c@example.com',
      phone: '0900000003'
    };

    store.saveStudent({
      student: newStudent,
      mode: 'add'
    });

    const postRequest = httpMock.expectOne(studentApiUrl);

    expect(postRequest.request.method).toBe('POST');
    expect(postRequest.request.body).toEqual({
      studentCode: 'SV003',
      fullName: 'Le Van C',
      email: 'c@example.com',
      phone: '0900000003',
      dateOfBirth: null,
      classId: null,
      faculty: null
    });

    postRequest.flush(toApiRecord(newStudent, 2));

    const getRequest = httpMock.expectOne(studentApiUrl);

    expect(getRequest.request.method).toBe('GET');

    getRequest.flush(toApiRecords([...mockStudents, newStudent]));

    expect(store.students()).toEqual(
      toFrontendStudents([...mockStudents, newStudent])
    );

    expect(store.successMessage()).toBe(
      'Thêm sinh viên thành công.'
    );

    expect(store.errorMessage()).toBe('');
    expect(store.loading()).toBe(false);
  });

  it('should display the API conflict message when saving duplicate data', () => {
    const newStudent: Student = {
      id: 'SV003',
      name: 'Le Van C',
      email: 'existing@example.com',
      phone: '0900000003'
    };

    store.saveStudent({
      student: newStudent,
      mode: 'add'
    });

    const request = httpMock.expectOne(studentApiUrl);
    request.flush(
      { message: 'Email đã được sử dụng.' },
      { status: 409, statusText: 'Conflict' }
    );

    expect(store.errorMessage()).toBe('Email đã được sử dụng.');
    expect(store.loading()).toBe(false);
  });

  it('should initialize sortBy with id and sort by student ID by default', () => {
    expect(store.sortBy()).toBe('id');

    const students: Student[] = [
      { id: 'SV002', name: 'An', email: 'an@example.com', phone: '0900000002' },
      { id: 'SV001', name: 'Zung', email: 'zung@example.com', phone: '0900000001' }
    ];

    store.loadStudents();
    httpMock.expectOne(studentApiUrl).flush(toApiRecords(students));

    expect(store.pageStudents().map((student) => student.code)).toEqual(['SV001', 'SV002']);
  });

  it('should search, filter, sort, and paginate consistently', () => {
    const students: Student[] = Array.from({ length: 7 }, (_, index) => ({
      id: `SV00${index + 1}`,
      name: `Sinh viên ${index + 1}`,
      email: `student${index + 1}@example.com`,
      phone: `090000000${index + 1}`,
      className: index < 4 ? 'CTK42' : 'CTK43',
      faculty: index % 2 === 0 ? 'Công nghệ thông tin' : 'Toán'
    }));

    const classStore = TestBed.inject(ClassStore);
    classStore.loadClasses();
    httpMock.expectOne(classApiUrl).flush([
      { id: 'CLS001', name: 'CTK42', department: 'Công nghệ thông tin', academicYear: '2024-2028' },
      { id: 'CLS002', name: 'CTK43', department: 'Toán', academicYear: '2024-2028' }
    ]);

    store.loadStudents();
    httpMock.expectOne(studentApiUrl).flush(toApiRecords(students));

    expect(store.pageStudents().map((student) => student.code)).toEqual([
      'SV001',
      'SV002',
      'SV003',
      'SV004',
      'SV005'
    ]);
    expect(store.totalPages()).toBe(2);

    store.setPage(2);
    expect(store.currentPage()).toBe(2);
    expect(store.pageStudents()).toHaveLength(2);

    store.setSearchTerm('cong nghe thong tin');
    expect(store.currentPage()).toBe(1);
    expect(store.filteredStudentCount()).toBe(4);

    store.setClassFilter('CLS001');
    store.setFacultyFilter('Công nghệ thông tin');
    expect(store.filteredStudents().map((student) => student.code)).toEqual([
      'SV001',
      'SV003'
    ]);

    store.setSortBy('id');
    store.setSortDirection('desc');
    expect(store.pageStudents().map((student) => student.code)).toEqual([
      'SV003',
      'SV001'
    ]);
  });

  it('should clamp the current page when refreshed data gets smaller', () => {
    const students: Student[] = Array.from({ length: 7 }, (_, index) => ({
      id: `SV00${index + 1}`,
      name: `Sinh viên ${index + 1}`,
      email: `student${index + 1}@example.com`,
      phone: `090000000${index + 1}`
    }));

    store.loadStudents();
    httpMock.expectOne(studentApiUrl).flush(toApiRecords(students));
    store.setPage(2);
    expect(store.currentPage()).toBe(2);

    store.loadStudents();
    httpMock.expectOne(studentApiUrl).flush(toApiRecords(students.slice(0, 3)));

    expect(store.currentPage()).toBe(1);
    expect(store.pageStudents()).toHaveLength(3);
  });

  it('should clear filters whose values disappear after a data refresh', () => {
    const students: Student[] = [
      {
        id: 'SV001',
        name: 'Nguyen Van A',
        email: 'a@example.com',
        phone: '0900000001',
        className: 'CTK42',
        faculty: 'Công nghệ thông tin'
      }
    ];

    store.loadStudents();
    httpMock.expectOne(studentApiUrl).flush(toApiRecords(students));
    store.setClassFilter('CTK42');
    store.setFacultyFilter('Công nghệ thông tin');

    store.loadStudents();
    httpMock.expectOne(studentApiUrl).flush(toApiRecords([{
      ...students[0],
      className: 'CTK43',
      faculty: 'Toán'
    }]));

    expect(store.classFilter()).toBe('');
    expect(store.facultyFilter()).toBe('');
    expect(store.filteredStudents()).toHaveLength(1);
  });

  it('should preserve a class ID filter after refreshing students', () => {
    const classStore = TestBed.inject(ClassStore);
    classStore.loadClasses();
    httpMock.expectOne(classApiUrl).flush([
      { id: 'CLS001', name: 'CTK42', department: 'Công nghệ thông tin', academicYear: '2024-2028' }
    ]);

    const students: Student[] = [{
      id: 'SV001',
      name: 'Nguyen Van A',
      email: 'a@example.com',
      phone: '0900000001',
      classId: 'CLS001',
      className: 'CTK42'
    }];

    store.loadStudents();
    httpMock.expectOne(studentApiUrl).flush(toApiRecords(students));
    store.setClassFilter('CLS001');

    store.loadStudents();
    httpMock.expectOne(studentApiUrl).flush(toApiRecords(students));

    expect(store.classFilter()).toBe('CLS001');
    expect(store.filteredStudents()).toEqual(toFrontendStudents(students));
  });
});
