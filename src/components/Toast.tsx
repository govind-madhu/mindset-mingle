import React, { useEffect, useState } from 'react';
import { X, CheckCircle, XCircle, AlertCircle, Info } from 'lucide-react';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'warning' | 'info';
  title: string;
  message?: string;
  duration?: number;
}

interface ToastProps {
  toast: ToastMessage;
  onClose: (id: string) => void;
}

const Toast: React.FC<ToastProps> = ({ toast, onClose }) => {
  const [isVisible, setIsVisible] = useState(false);
  const [isLeaving, setIsLeaving] = useState(false);

  useEffect(() => {
    // Trigger entrance animation
    const timer = setTimeout(() => setIsVisible(true), 10);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (toast.duration !== 0) {
      const timer = setTimeout(() => {
        handleClose();
      }, toast.duration || 5000);
      return () => clearTimeout(timer);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [toast.duration]);

  const handleClose = () => {
    setIsLeaving(true);
    setTimeout(() => {
      onClose(toast.id);
    }, 300);
  };

  const getIcon = () => {
    switch (toast.type) {
      case 'success':
        return <CheckCircle className="h-5 w-5 text-green-400" />;
      case 'error':
        return <XCircle className="h-5 w-5 text-red-400" />;
      case 'warning':
        return <AlertCircle className="h-5 w-5 text-yellow-400" />;
      case 'info':
        return <Info className="h-5 w-5 text-blue-400" />;
      default:
        return <Info className="h-5 w-5 text-blue-400" />;
    }
  };

  const getColorClasses = () => {
    switch (toast.type) {
      case 'success':
        return 'bg-green-50 border-green-200';
      case 'error':
        return 'bg-red-50 border-red-200';
      case 'warning':
        return 'bg-yellow-50 border-yellow-200';
      case 'info':
        return 'bg-blue-50 border-blue-200';
      default:
        return 'bg-blue-50 border-blue-200';
    }
  };

  return (
    <div
      className={`
        transform transition-all duration-300 ease-in-out
        ${isVisible && !isLeaving ? 'translate-y-0 opacity-100 scale-100' : '-translate-y-4 opacity-0 scale-95'}
        w-full max-w-md bg-white border rounded-xl shadow-2xl pointer-events-auto overflow-hidden
        ${toast.type === 'success' ? 'border-green-100' : ''}
        ${toast.type === 'error' ? 'border-red-100' : ''}
        ${toast.type === 'warning' ? 'border-yellow-100' : ''}
        ${toast.type === 'info' ? 'border-blue-100' : ''}
      `}
    >
      <div className="p-4 flex gap-4 items-start">
        <div className={`flex-shrink-0 rounded-full p-2 
          ${toast.type === 'success' ? 'bg-green-50' : ''}
          ${toast.type === 'error' ? 'bg-red-50' : ''}
          ${toast.type === 'warning' ? 'bg-yellow-50' : ''}
          ${toast.type === 'info' ? 'bg-blue-50' : ''}
        `}>
          {getIcon()}
        </div>
        <div className="flex-1 pt-0.5">
          <p className="text-sm font-semibold text-gray-900">
            {toast.title}
          </p>
          {toast.message && (
            <p className="mt-1 text-sm text-gray-600 leading-relaxed">
              {toast.message}
            </p>
          )}
        </div>
        <button
          className="flex-shrink-0 text-gray-400 hover:text-gray-600 transition-colors p-1 rounded-md hover:bg-gray-100"
          onClick={handleClose}
        >
          <span className="sr-only">Close</span>
          <X className="h-4 w-4" />
        </button>
      </div>
      {/* Progress Bar (Optional) */}
      <div className={`h-1 w-full 
        ${toast.type === 'success' ? 'bg-green-50' : ''}
        ${toast.type === 'error' ? 'bg-red-50' : ''}
        ${toast.type === 'warning' ? 'bg-yellow-50' : ''}
        ${toast.type === 'info' ? 'bg-blue-50' : ''}
      `}>
        <div
          className={`h-full transition-all duration-100 ease-linear
            ${toast.type === 'success' ? 'bg-green-500' : ''}
            ${toast.type === 'error' ? 'bg-red-500' : ''}
            ${toast.type === 'warning' ? 'bg-yellow-500' : ''}
            ${toast.type === 'info' ? 'bg-blue-500' : ''}
          `}
          style={{ width: isVisible && !isLeaving ? '0%' : '100%', transitionDuration: `${toast.duration || 5000}ms` }}
        />
      </div>
    </div>
  );
};

export default Toast;
