import { Edit, Trash2, UtensilsCrossed, ChefHat } from 'lucide-react';
import { Card, CardContent } from '../ui/card';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { Switch } from '../ui/switch';
import { formatPrice, capitalize } from '../../utils/formatters';
import { cn } from '../../utils/cn';

const MenuItemCard = ({ item, onEdit, onToggle, onDelete }) => {
  return (
    <Card className={cn(
      'overflow-hidden transition-all',
      !item.isAvailable && 'opacity-60'
    )}>
      <CardContent className="p-4">
        <div className="flex gap-4">
          {/* Image or placeholder */}
          <div className="w-20 h-20 bg-muted rounded-lg flex items-center justify-center shrink-0 relative">
            {item.imageUrl ? (
              <img
                src={item.imageUrl}
                alt={item.name}
                className="w-full h-full object-cover rounded-lg"
              />
            ) : item.isComposable ? (
              <ChefHat className="w-8 h-8 text-orange-500" />
            ) : (
              <UtensilsCrossed className="w-8 h-8 text-muted-foreground" />
            )}
            {item.isComposable && (
              <div className="absolute -top-1 -right-1 w-6 h-6 bg-orange-500 rounded-full flex items-center justify-center">
                <ChefHat className="w-3.5 h-3.5 text-white" />
              </div>
            )}
          </div>

          {/* Content */}
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <h3 className="font-semibold truncate">{capitalize(item.name)}</h3>
                  {item.isComposable && (
                    <Badge className="bg-orange-500 text-white border-orange-600 dark:bg-orange-600 dark:border-orange-500">
                      À composer
                    </Badge>
                  )}
                </div>
                {item.description && (
                  <p className="text-sm text-muted-foreground line-clamp-2 mt-1">
                    {item.description}
                  </p>
                )}
                {item.isComposable && (item.ingredients?.length > 0 || item.sauces?.length > 0) && (
                  <div className="mt-2 text-xs text-muted-foreground">
                    {item.ingredients?.length > 0 && (
                      <span>🥗 {item.ingredients.slice(0, 3).join(', ')}{item.ingredients.length > 3 && '...'}</span>
                    )}
                    {item.sauces?.length > 0 && (
                      <span className="ml-2">🧂 {item.sauces.slice(0, 2).join(', ')}{item.sauces.length > 2 && '...'}</span>
                    )}
                  </div>
                )}
              </div>
              {!item.isAvailable && (
                <Badge variant="destructive" className="shrink-0">Rupture</Badge>
              )}
            </div>

            <div className="flex items-center justify-between mt-3">
              <span className="text-lg font-bold text-primary">
                {formatPrice(item.price)}
              </span>

              <div className="flex items-center gap-2">
                {/* Toggle availability */}
                <Switch
                  checked={item.isAvailable}
                  onCheckedChange={() => onToggle?.(item.id)}
                  aria-label="Disponibilité"
                />

                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onEdit?.(item)}
                >
                  <Edit className="w-4 h-4" />
                </Button>

                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onDelete?.(item)}
                  className="text-destructive hover:text-destructive"
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default MenuItemCard;
