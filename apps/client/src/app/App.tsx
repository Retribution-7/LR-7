import { useEffect } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuthStore } from '@/entities/user';
import { CategoriesPage } from '@/pages/categories';
import { CompaniesPage, CompanyDetailPage } from '@/pages/companies';
import { ForgotPasswordPage } from '@/pages/forgot-password';
import { LoginPage } from '@/pages/login';
import { NotFoundPage } from '@/pages/not-found';
import { ProfilePage } from '@/pages/profile';
import { RegisterPage } from '@/pages/register';
import { ReportPage } from '@/pages/report';
import { ResetPasswordPage } from '@/pages/reset-password';
import { EmployeesPage, EmployeeDetailPage } from '@/pages/employees';
import { UsersPage } from '@/pages/users';
import { WorksPage } from '@/pages/works';
import { Toaster } from '@/shared/ui';
import { Layout } from '@/widgets/app-layout';
import { RequireAuth } from './router';

export default function App() {
  const init = useAuthStore((s) => s.init);

  useEffect(() => {
    void init();
  }, [init]);

  return (
    <>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />

        <Route
          element={
            <RequireAuth>
              <Layout />
            </RequireAuth>
          }
        >
          <Route index element={<Navigate to="/employees" replace />} />
          <Route path="employees" element={<EmployeesPage />} />
          <Route path="employees/:id" element={<EmployeeDetailPage />} />
          <Route path="companies" element={<CompaniesPage />} />
          <Route path="companies/:id" element={<CompanyDetailPage />} />
          <Route path="works" element={<WorksPage />} />
          <Route path="categories" element={<CategoriesPage />} />
          <Route path="report" element={<ReportPage />} />
          <Route path="profile" element={<ProfilePage />} />
          <Route
            path="users"
            element={
              <RequireAuth roles={['admin']}>
                <UsersPage />
              </RequireAuth>
            }
          />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
      <Toaster />
    </>
  );
}
