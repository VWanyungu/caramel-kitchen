import React, { forwardRef } from 'react'

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'dark' | 'outline' | 'ghost' | 'chip'
  size?: 'sm' | 'md' | 'lg'
  fullWidth?: boolean
  isActive?: boolean
  icon?: React.ReactNode
  iconPosition?: 'left' | 'right'
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      variant = 'secondary',
      size = 'md',
      fullWidth = false,
      isActive = false,
      icon,
      iconPosition = 'left',
      children,
      className = '',
      type = 'button',
      ...props
    },
    ref
  ) => {
    // Base classes matching FiltersModal style
    const baseClasses =
      'inline-flex items-center justify-center font-sans font-semibold cursor-pointer transition-colors duration-150 motion-reduce:transition-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-caramel disabled:opacity-50 disabled:cursor-not-allowed select-none'

    // Size variants
    const sizeClasses = {
      sm: 'px-4 py-1.5 text-xs rounded-full',
      md: 'px-6 py-2.5 text-xs rounded-full',
      lg: 'px-7 py-3.5 text-sm rounded-full',
    }[size]

    // Style variants matching established design system
    let variantClasses = ''

    if (variant === 'chip') {
      variantClasses = isActive
        ? 'border border-ink bg-ink text-canvas shadow-xs'
        : 'border border-line text-muted bg-canvas hover:bg-ink/5'
    } else {
      switch (variant) {
        case 'primary':
          variantClasses = 'bg-caramel hover:bg-caramel/90 text-white shadow-xs border border-transparent'
          break
        case 'dark':
          variantClasses = 'bg-canvas hover:bg-caramel/90 text-caramel hover:text-white border border-caramel/30 shadow-xs'
          break
        case 'secondary':
        case 'outline':
          variantClasses = 'bg-canvas dark:bg-transparent hover:bg-ink/5 dark:hover:bg-caramel/20 text-ink border border-line shadow-xs'
          break
        case 'ghost':
          variantClasses = 'bg-transparent text-muted hover:text-ink hover:bg-surface border border-transparent'
          break
      }
    }

    const widthClass = fullWidth ? 'w-full' : ''

    return (
      <button
        ref={ref}
        type={type}
        className={`${baseClasses} ${sizeClasses} ${variantClasses} ${widthClass} ${className}`.trim()}
        {...props}
      >
        {icon && iconPosition === 'left' && (
          <span className="shrink-0 mr-2 flex items-center">{icon}</span>
        )}
        <span>{children}</span>
        {icon && iconPosition === 'right' && (
          <span className="shrink-0 ml-2 flex items-center">{icon}</span>
        )}
      </button>
    )
  }
)

Button.displayName = 'Button'
