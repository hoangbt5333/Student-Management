import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { environment } from '../../../../environments/environment';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  let service: AuthService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        AuthService
      ]
    });

    service = TestBed.inject(AuthService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('posts credentials to the Spring login endpoint', () => {
    let result: unknown;
    service.login({
      username: 'gv001',
      password: 'Gv123456!'
    }).subscribe(user => {
      result = user;
    });

    const request = httpMock.expectOne(`${environment.authApiUrl}/login`);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({
      username: 'gv001',
      password: 'Gv123456!'
    });
    request.flush({
        id: 'USR002',
        username: 'gv001',
        displayName: 'Nguyễn Văn Giảng',
        email: undefined,
        role: 'teacher',
        status: 'active',
        teacherId: 'GV001'
      });

    expect(result).toEqual({
      id: 'USR002',
      username: 'gv001',
      displayName: 'Nguyễn Văn Giảng',
      email: undefined,
      role: 'teacher',
      status: 'active',
      teacherId: 'GV001'
    });
  });

  it('passes an unauthorized response through to the store', () => {
    let errorResult: unknown;

    service.login({
      username: 'admin',
      password: 'wrong-password'
    }).subscribe({
      error: (error) => {
        errorResult = error;
      }
    });

    const request = httpMock.expectOne(`${environment.authApiUrl}/login`);
    request.flush(
      { message: 'Tên đăng nhập hoặc mật khẩu không chính xác.' },
      { status: 401, statusText: 'Unauthorized' }
    );

    expect(errorResult).toBeDefined();
  });
});
