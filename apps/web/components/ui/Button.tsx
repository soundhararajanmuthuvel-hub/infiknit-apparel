import React from 'react';
import { cn } from '@/lib/utils';
import { Loader2 } from 'lucide-react';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  isLoading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = 'primary',
      size = 'md',
      isLoading = false,
      disabled,
      children,
      leftIcon,
      rightIcon,
      ...props
    },
    ref
  ) => {
    const baseStyles =
      'inline-flex items-center justify-center font-medium transition-colors duration-150 rounded-sm focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed select-none';

    const variants = {
      primary:
        'bg-brand-navy text-brand-canvas hover:bg-brand-navy-light focus:ring-brand-navy border border-transparent shadow-sm',
      secondary:
        'bg-brand-gold text-brand-navy hover:bg-brand-gold-hover focus:ring-brand-gold border border-transparent font-semibold shadow-sm',
      outline:
        'border border-brand-border bg-transparent text-brand-navy hover:bg-brand-surface-alt focus:ring-brand-navy',
      ghost:
        'bg-transparent text-brand-navy hover:bg-brand-surface-alt focus:ring-brand-navy',
      danger:
        'bg-red-600 text-white hover:bg-red-700 focus:ring-red-600 border border-transparent shadow-sm'
    };

    const sizes = {
      sm: 'px-3 py-1.5 text-xs tracking-wider uppercase',
      md: 'px-4 py-2.5 text-sm',
      lg: 'px-6 py-3.5 text-base tracking-wide'
    };

    return (
      <button
        ref={ref}
        disabled={disabled || isLoading}
        className={cn(baseStyles, variants[variant], sizes[size], className)}
        {...props}
      >
        {isLoading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
        {!isLoading && leftIcon && <span className="mr-2 inline-flex">{leftIcon}</span>}
        {children}
        {!isLoading && rightIcon && <span className="ml-2 inline-flex">{rightIcon}</span>}
      </button>
    );
  }
);

Button.displayName = 'Button';
