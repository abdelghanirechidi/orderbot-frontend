import { useState } from 'react';
import { Check, ChefHat, X } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '../ui/dialog';
import { Button } from '../ui/button';
import { cn } from '../../utils/cn';
import { formatPrice } from '../../utils/formatters';

const CustomizeItemModal = ({ open, onClose, item, onConfirm }) => {
  const [selectedIngredients, setSelectedIngredients] = useState([]);
  const [selectedSauces, setSelectedSauces] = useState([]);

  if (!item) return null;

  const handleClose = () => {
    setSelectedIngredients([]);
    setSelectedSauces([]);
    onClose();
  };

  const handleConfirm = () => {
    onConfirm({
      ...item,
      customization: {
        ingredients: selectedIngredients,
        sauces: selectedSauces,
      },
    });
    handleClose();
  };

  const toggleIngredient = (ingredient) => {
    setSelectedIngredients((prev) =>
      prev.includes(ingredient)
        ? prev.filter((i) => i !== ingredient)
        : [...prev, ingredient]
    );
  };

  const toggleSauce = (sauce) => {
    setSelectedSauces((prev) =>
      prev.includes(sauce)
        ? prev.filter((s) => s !== sauce)
        : [...prev, sauce]
    );
  };

  const hasIngredients = item.ingredients?.length > 0;
  const hasSauces = item.sauces?.length > 0;
  const canConfirm = selectedIngredients.length > 0 || selectedSauces.length > 0;

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ChefHat className="w-5 h-5 text-orange-500" />
            Composer : {item.name}
          </DialogTitle>
        </DialogHeader>

        <div className="py-4 space-y-6 max-h-[60vh] overflow-y-auto">
          {/* Price */}
          <div className="text-center">
            <span className="text-2xl font-bold text-primary">
              {formatPrice(item.price)}
            </span>
          </div>

          {/* Ingredients */}
          {hasIngredients && (
            <div>
              <h3 className="font-semibold mb-3 flex items-center gap-2">
                <span>🥗</span>
                Ingrédients
                <span className="text-xs text-muted-foreground font-normal">
                  (choisissez au moins 1)
                </span>
              </h3>
              <div className="grid grid-cols-2 gap-2">
                {item.ingredients.map((ingredient) => {
                  const isSelected = selectedIngredients.includes(ingredient);
                  return (
                    <button
                      key={ingredient}
                      onClick={() => toggleIngredient(ingredient)}
                      className={cn(
                        'relative p-3 rounded-lg border-2 transition-all text-left',
                        isSelected
                          ? 'border-orange-500 bg-orange-50 dark:bg-orange-900/20'
                          : 'border-border hover:border-orange-300'
                      )}
                    >
                      <span className="text-sm font-medium">{ingredient}</span>
                      {isSelected && (
                        <div className="absolute top-1 right-1 w-5 h-5 bg-orange-500 rounded-full flex items-center justify-center">
                          <Check className="w-3 h-3 text-white" />
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Sauces */}
          {hasSauces && (
            <div>
              <h3 className="font-semibold mb-3 flex items-center gap-2">
                <span>🧂</span>
                Sauces
                <span className="text-xs text-muted-foreground font-normal">
                  (optionnel)
                </span>
              </h3>
              <div className="grid grid-cols-2 gap-2">
                {item.sauces.map((sauce) => {
                  const isSelected = selectedSauces.includes(sauce);
                  return (
                    <button
                      key={sauce}
                      onClick={() => toggleSauce(sauce)}
                      className={cn(
                        'relative p-3 rounded-lg border-2 transition-all text-left',
                        isSelected
                          ? 'border-orange-500 bg-orange-50 dark:bg-orange-900/20'
                          : 'border-border hover:border-orange-300'
                      )}
                    >
                      <span className="text-sm font-medium">{sauce}</span>
                      {isSelected && (
                        <div className="absolute top-1 right-1 w-5 h-5 bg-orange-500 rounded-full flex items-center justify-center">
                          <Check className="w-3 h-3 text-white" />
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Summary */}
          {canConfirm && (
            <div className="p-3 rounded-lg bg-muted">
              <p className="text-sm font-medium mb-2">Votre composition :</p>
              <div className="space-y-1 text-sm text-muted-foreground">
                {selectedIngredients.length > 0 && (
                  <p>🥗 {selectedIngredients.join(', ')}</p>
                )}
                {selectedSauces.length > 0 && (
                  <p>🧂 {selectedSauces.join(', ')}</p>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex gap-3">
          <Button
            variant="outline"
            onClick={handleClose}
            className="flex-1"
          >
            Annuler
          </Button>
          <Button
            onClick={handleConfirm}
            disabled={!canConfirm}
            className="flex-1 bg-orange-500 hover:bg-orange-600"
          >
            Ajouter au panier
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default CustomizeItemModal;
