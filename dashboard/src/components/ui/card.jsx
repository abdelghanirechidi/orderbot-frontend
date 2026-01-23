import * as React from 'react';
import { cn } from '../../utils/cn';

/**
 * Premium Card component with dark theme optimization
 * Features: subtle gradients, glow effects, smooth transitions
 */
const Card = React.forwardRef(({ className, variant = 'default', ...props }, ref) => (
  <div
    ref={ref}
    className={cn(
      // Base styles
      'relative rounded-2xl text-card-foreground transition-all duration-300',
      // Premium dark card styling
      'bg-gradient-to-b from-card to-card/95',
      'border border-border/50',
      // Shadow system
      'shadow-sm shadow-black/20',
      // Hover effects
      'hover:shadow-lg hover:shadow-black/30',
      'hover:border-border/80',
      // Inner highlight for depth
      'before:absolute before:inset-0 before:rounded-2xl before:pointer-events-none',
      'before:bg-gradient-to-b before:from-white/[0.02] before:to-transparent',
      // Variants
      variant === 'elevated' && 'bg-card-elevated border-white/[0.08]',
      variant === 'glass' && 'glass',
      className
    )}
    {...props}
  />
));
Card.displayName = 'Card';

const CardHeader = React.forwardRef(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn('relative flex flex-col space-y-1.5 p-5', className)}
    {...props}
  />
));
CardHeader.displayName = 'CardHeader';

const CardTitle = React.forwardRef(({ className, ...props }, ref) => (
  <h3
    ref={ref}
    className={cn(
      'text-lg font-semibold leading-none tracking-tight',
      'font-display', // Use display font for titles
      className
    )}
    {...props}
  />
));
CardTitle.displayName = 'CardTitle';

const CardDescription = React.forwardRef(({ className, ...props }, ref) => (
  <p
    ref={ref}
    className={cn('text-sm text-muted-foreground', className)}
    {...props}
  />
));
CardDescription.displayName = 'CardDescription';

const CardContent = React.forwardRef(({ className, ...props }, ref) => (
  <div ref={ref} className={cn('relative p-5 pt-0', className)} {...props} />
));
CardContent.displayName = 'CardContent';

const CardFooter = React.forwardRef(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn(
      'relative flex items-center p-5 pt-0',
      'border-t border-border/30 mt-4 pt-4',
      className
    )}
    {...props}
  />
));
CardFooter.displayName = 'CardFooter';

export { Card, CardHeader, CardFooter, CardTitle, CardDescription, CardContent };
