import React from 'react';
import { cn } from '@/lib/utils';
import { AlertCircle, CheckCircle2, Info, AlertTriangle } from 'lucide-react';

export interface AlertProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'info' | 'success' | 'warning' | 'error';
  title?: string;
}

export const Alert: React.FC<AlertProps> = ({
  className,
  variant = 'info',
  title,
  children,
  ...props
}) => {
  const icons = {
    info: <Info className="w-5 h-5 text-blue-700 flex-shrink-0" />,
    success: <CheckCircle2 className="w-5 h-5 text-emerald-700 flex-shrink-0" />,
    warning: <AlertTriangle className="w-5 h-5 text-amber-700 flex-shrink-0" />,
    error: <AlertCircle className="w-5 h-5 text-red-700 flex-shrink-0" />
  };

  const variants = {
    info: 'bg-blue-50/80 border-blue-200 text-blue-900',
    success: 'bg-emerald-50/80 border-emerald-200 text-emerald-900',
    warning: 'bg-amber-50/80 border-amber-200 text-amber-900',
    error: 'bg-red-50/80 border-red-200 text-red-900'
  };

  return (
    <div
      role="alert"
      className={cn('flex items-start gap-3 p-4 border rounded-sm', variants[variant], className)}
      {...props}
    >
      {icons[variant]}
      <div className="flex-1 text-sm space-y-1">
        {title && <h5 className="font-semibold leading-none tracking-tight">{title}</h5>}
        <div className="text-sm opacity-90 leading-relaxed">{children}</div>
      </div>
    </div>
  );
};
