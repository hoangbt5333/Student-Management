export interface Student {
  id: string;
  code?: string;
  name: string;
  email: string;
  phone: string;
  classId?: string;
  className?: string;
  dateOfBirth?: string;
  faculty?: string;
  status?: 'active' | 'inactive';
}
