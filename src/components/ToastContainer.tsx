'use client';

import React, { createContext, useContext, useState, ReactNode } from 'react';
import Toast, { ToastMessage } from './Toast';

interface ToastContextType {
  showToast: (toast: Omit<ToastMessage, 'id'>) => void;
  showSuccess: (title: string, message?: string) => void;
  showError: (title: string, message?: string) => void;
  showWarning: (title: string, message?: string) => void;
  showInfo: (title: string, message?: string) => void;
  showLoading: (title: string, message?: string) => string;
  updateToast: (id: string, updates: Partial<Omit<ToastMessage, 'id'>>) => void;
  removeToast: (id: string) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export const useToast = () => {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
};

interface ToastProviderProps {
  children: ReactNode;
}

export const ToastProvider: React.FC<ToastProviderProps> = ({ children }) => {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const generateId = () => Math.random().toString(36).substr(2, 9);

  const showToast = (toast: Omit<ToastMessage, 'id'>) => {
    const newToast: ToastMessage = {
      ...toast,
      id: generateId(),
    };
    setToasts(prev => [...prev, newToast]);
  };

  const showSuccess = (title: string, message?: string) => {
    showToast({ type: 'success', title, message, duration: 4000 });
  };

  const showError = (title: string, message?: string) => {
    showToast({ type: 'error', title, message, duration: 6000 });
  };

  const showWarning = (title: string, message?: string) => {
    showToast({ type: 'warning', title, message, duration: 5000 });
  };

  const showInfo = (title: string, message?: string) => {
    showToast({ type: 'info', title, message, duration: 4000 });
  };

  const showLoading = (title: string, message?: string): string => {
    const id = generateId();
    const newToast: ToastMessage = {
      id,
      type: 'info',
      title,
      message,
      duration: 0, // Don't auto-dismiss loading toasts
    };
    setToasts(prev => [...prev, newToast]);
    return id;
  };

  const updateToast = (id: string, updates: Partial<Omit<ToastMessage, 'id'>>) => {
    setToasts(prev =>
      prev.map(toast =>
        toast.id === id ? { ...toast, ...updates } : toast
      )
    );
  };

  const removeToast = (id: string) => {
    setToasts(prev => prev.filter(toast => toast.id !== id));
  };

  return (
    <ToastContext.Provider value={{ showToast, showSuccess, showError, showWarning, showInfo, showLoading, updateToast, removeToast }}>
      {children}

      {/* Toast Container */}
      {/* Toast Container */}
      <div className="fixed top-4 left-0 right-0 z-[100] flex flex-col items-center space-y-2 pointer-events-none px-4">
        {toasts.map(toast => (
          <Toast
            key={toast.id}
            toast={toast}
            onClose={removeToast}
          />
        ))}
      </div>
    </ToastContext.Provider>
  );
};
