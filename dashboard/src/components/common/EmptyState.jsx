import { Button } from '../ui/button';

const EmptyState = ({ icon: Icon, title, description, action, onAction }) => {
  return (
    <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
      {Icon && (
        <div className="flex items-center justify-center w-16 h-16 mb-4 bg-muted rounded-full">
          <Icon className="w-8 h-8 text-muted-foreground" />
        </div>
      )}
      <h3 className="text-lg font-semibold mb-2">{title}</h3>
      {description && (
        <p className="text-muted-foreground max-w-md mb-4">{description}</p>
      )}
      {action && onAction && (
        <Button onClick={onAction}>{action}</Button>
      )}
    </div>
  );
};

export default EmptyState;
