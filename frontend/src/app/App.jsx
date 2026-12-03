import { RouterProvider } from 'react-router-dom';
import { ThemeProvider } from '../context/ThemeContext';
import { ToastProvider } from '../context/ToastContext';
import { ConfirmProvider } from '../context/ConfirmContext';
import { DataProvider } from '../context/DataContext';
import { BreadcrumbProvider } from '../context/BreadcrumbContext';
import { router } from './router';

export default function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <ConfirmProvider>
          <DataProvider>
            <BreadcrumbProvider>
              <RouterProvider router={router} />
            </BreadcrumbProvider>
          </DataProvider>
        </ConfirmProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}
