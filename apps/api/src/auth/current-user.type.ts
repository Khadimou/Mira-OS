export interface CurrentUser {
  id: string;
  email: string;
  companyId: string;
  roles: string[];
  permissions: string[];
}
