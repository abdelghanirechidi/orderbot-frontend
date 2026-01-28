import { useState, useEffect, useRef } from 'react';
import {
  Image,
  Upload,
  X,
  ChefHat,
  Plus,
  Trash2,
  GripVertical,
  Package,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '../ui/dialog';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import LoadingSpinner from '../common/LoadingSpinner';
import { capitalize } from '../../utils/formatters';
import { cn } from '../../utils/cn';
import * as stockApi from '../../api/stock';

// Sauces communes prédéfinies
const COMMON_SAUCES = [
  'Sauce Blanche',
  'Sauce Samourai',
  'Sauce Algérienne',
  'Sauce Harissa',
  'Ketchup',
  'Mayonnaise',
  'Moutarde',
  'Sauce Barbecue',
  'Sauce Curry',
  'Sauce Andalouse',
];

// Ingrédients communs prédéfinis
const COMMON_INGREDIENTS = [
  'Salade',
  'Tomate',
  'Oignon',
  'Chou Rouge',
  'Carotte Râpée',
  'Maïs',
  'Fromage',
  'Cornichons',
  'Olives',
  'Piment',
];

const AddItemModal = ({ open, onClose, categories, onSubmit, loading, editItem = null }) => {
  const isEditing = !!editItem;
  const fileInputRef = useRef(null);

  const [formData, setFormData] = useState({
    categoryId: '',
    name: '',
    description: '',
    price: '',
    isAvailable: true,
    imageUrl: '',
    isComposable: false,
  });
  const [imagePreview, setImagePreview] = useState(null);
  const [selectedIngredients, setSelectedIngredients] = useState([]);
  const [selectedSauces, setSelectedSauces] = useState([]);
  const [customIngredient, setCustomIngredient] = useState('');
  const [customSauce, setCustomSauce] = useState('');
  const [error, setError] = useState(null);

  // Stock ingredients (optional feature)
  const [stockItems, setStockItems] = useState([]);
  const [stockIngredientsExpanded, setStockIngredientsExpanded] = useState(false);
  const [selectedStockIngredients, setSelectedStockIngredients] = useState([]);
  const [loadingStock, setLoadingStock] = useState(false);

  // Load stock items when modal opens
  useEffect(() => {
    if (open) {
      loadStockItems();
    }
  }, [open]);

  // Load linked stock ingredients if editing
  useEffect(() => {
    if (open && editItem && stockIngredientsExpanded) {
      loadLinkedIngredients();
    }
  }, [open, editItem, stockIngredientsExpanded]);

  // Reset form when modal opens or editItem changes
  useEffect(() => {
    if (open) {
      if (editItem) {
        setFormData({
          categoryId: editItem.categoryId || '',
          name: editItem.name || '',
          description: editItem.description || '',
          price: editItem.price?.toString() || '',
          isAvailable: editItem.isAvailable ?? true,
          imageUrl: editItem.imageUrl || '',
          isComposable: editItem.isComposable || false,
        });
        setImagePreview(editItem.imageUrl || null);
        // Charger les ingredients/sauces si existants
        setSelectedIngredients(editItem.ingredients || []);
        setSelectedSauces(editItem.sauces || []);
      } else {
        setFormData({
          categoryId: '',
          name: '',
          description: '',
          price: '',
          isAvailable: true,
          imageUrl: '',
          isComposable: false,
        });
        setImagePreview(null);
        setSelectedIngredients([]);
        setSelectedSauces([]);
      }
      setError(null);
      setCustomIngredient('');
      setCustomSauce('');
      setSelectedStockIngredients([]);
    }
  }, [open, editItem]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData({
      ...formData,
      [name]: type === 'checkbox' ? checked : value,
    });
  };

  const handleImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      // Vérifier la taille (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        setError('L\'image ne doit pas dépasser 5 MB');
        return;
      }

      // Créer un preview
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result);
        setFormData({ ...formData, imageUrl: reader.result });
      };
      reader.readAsDataURL(file);
    }
  };

  const removeImage = () => {
    setImagePreview(null);
    setFormData({ ...formData, imageUrl: '' });
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const toggleIngredient = (ingredient) => {
    if (selectedIngredients.includes(ingredient)) {
      setSelectedIngredients(selectedIngredients.filter((i) => i !== ingredient));
    } else {
      setSelectedIngredients([...selectedIngredients, ingredient]);
    }
  };

  const toggleSauce = (sauce) => {
    if (selectedSauces.includes(sauce)) {
      setSelectedSauces(selectedSauces.filter((s) => s !== sauce));
    } else {
      setSelectedSauces([...selectedSauces, sauce]);
    }
  };

  const addCustomIngredient = () => {
    if (customIngredient.trim() && !selectedIngredients.includes(customIngredient.trim())) {
      setSelectedIngredients([...selectedIngredients, customIngredient.trim()]);
      setCustomIngredient('');
    }
  };

  const addCustomSauce = () => {
    if (customSauce.trim() && !selectedSauces.includes(customSauce.trim())) {
      setSelectedSauces([...selectedSauces, customSauce.trim()]);
      setCustomSauce('');
    }
  };

  // Stock ingredients management
  const loadStockItems = async () => {
    try {
      setLoadingStock(true);
      const items = await stockApi.getStockItems();
      setStockItems(items);
    } catch (err) {
      // Silently fail - stock is optional
      console.log('Stock not available:', err);
    } finally {
      setLoadingStock(false);
    }
  };

  const loadLinkedIngredients = async () => {
    if (!editItem?.id) return;
    try {
      const links = await stockApi.getMenuItemIngredients(editItem.id);
      setSelectedStockIngredients(
        links.map((link) => ({
          stockItemId: link.stockItem.id,
          name: link.stockItem.name,
          unit: link.stockItem.unit,
          quantityNeeded: link.quantityNeeded,
        }))
      );
    } catch (err) {
      console.log('Error loading linked ingredients:', err);
    }
  };

  const addStockIngredient = (stockItem) => {
    if (!selectedStockIngredients.find((i) => i.stockItemId === stockItem.id)) {
      setSelectedStockIngredients([
        ...selectedStockIngredients,
        {
          stockItemId: stockItem.id,
          name: stockItem.name,
          unit: stockItem.unit,
          quantityNeeded: 1,
        },
      ]);
    }
  };

  const updateIngredientQuantity = (stockItemId, quantity) => {
    setSelectedStockIngredients(
      selectedStockIngredients.map((ing) =>
        ing.stockItemId === stockItemId ? { ...ing, quantityNeeded: quantity } : ing
      )
    );
  };

  const removeStockIngredient = (stockItemId) => {
    setSelectedStockIngredients(
      selectedStockIngredients.filter((ing) => ing.stockItemId !== stockItemId)
    );
  };

  const saveStockIngredients = async (menuItemId) => {
    try {
      // Remove all existing links first if editing
      if (editItem) {
        const existing = await stockApi.getMenuItemIngredients(menuItemId);
        await Promise.all(
          existing.map((link) =>
            stockApi.removeIngredientFromMenuItem(menuItemId, link.stockItem.id)
          )
        );
      }

      // Add new links if any
      if (selectedStockIngredients.length > 0) {
        await Promise.all(
          selectedStockIngredients.map((ing) =>
            stockApi.linkIngredientToMenuItem(menuItemId, {
              stockItemId: ing.stockItemId,
              quantityNeeded: parseFloat(ing.quantityNeeded),
            })
          )
        );
      }
    } catch (err) {
      console.error('Error saving stock ingredients:', err);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (!formData.categoryId || !formData.name || !formData.price) {
      setError('Veuillez remplir tous les champs obligatoires');
      return;
    }

    try {
      const submitData = {
        ...formData,
        name: capitalize(formData.name),
        price: parseFloat(formData.price),
      };

      // Ajouter les ingredients/sauces si produit composable
      if (formData.isComposable) {
        submitData.ingredients = selectedIngredients;
        submitData.sauces = selectedSauces;
      }

      const result = await onSubmit(submitData, isEditing ? editItem.id : null);

      // Save stock ingredients (or remove them if editing)
      if (result && (selectedStockIngredients.length > 0 || isEditing)) {
        await saveStockIngredients(result.id);
      }

      onClose();
    } catch (err) {
      setError(err.response?.data?.error || `Erreur lors de ${isEditing ? 'la modification' : 'la création'}`);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="w-[calc(100vw-1.5rem)] max-w-2xl max-h-[85vh] sm:max-h-[90vh] overflow-y-auto p-4 sm:p-6">
        <DialogHeader>
          <DialogTitle className="text-base sm:text-lg">{isEditing ? 'Modifier l\'article' : 'Ajouter un article'}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-6">
          {/* Image upload section */}
          <div className="space-y-2">
            <label className="block text-sm font-medium">Image du produit</label>
            <div className="flex items-start gap-3 sm:gap-4">
              {/* Preview */}
              <div
                onClick={() => fileInputRef.current?.click()}
                className={cn(
                  'relative w-24 h-24 sm:w-32 sm:h-32 rounded-xl border-2 border-dashed cursor-pointer transition-all shrink-0',
                  'flex items-center justify-center overflow-hidden',
                  imagePreview
                    ? 'border-primary bg-primary/5'
                    : 'border-border hover:border-primary/50 bg-muted/30'
                )}
              >
                {imagePreview ? (
                  <>
                    <img
                      src={imagePreview}
                      alt="Preview"
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        removeImage();
                      }}
                      className="absolute top-1 right-1 p-1 bg-destructive text-white rounded-full hover:bg-destructive/90"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </>
                ) : (
                  <div className="text-center p-2 sm:p-4">
                    <Upload className="w-6 h-6 sm:w-8 sm:h-8 mx-auto text-muted-foreground mb-1 sm:mb-2" />
                    <p className="text-[10px] sm:text-xs text-muted-foreground">Ajouter</p>
                  </div>
                )}
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                className="hidden"
              />
              <div className="flex-1 text-[10px] sm:text-xs text-muted-foreground">
                <p>Formats : JPG, PNG, WebP</p>
                <p>Taille max : 5 MB</p>
                <p className="mt-1 hidden sm:block">Conseillé : 400x400px minimum</p>
              </div>
            </div>
          </div>

          {/* Basic fields */}
          <div className="grid grid-cols-2 gap-3 sm:gap-4">
            <div>
              <label className="block text-xs sm:text-sm font-medium mb-1">Catégorie *</label>
              <select
                name="categoryId"
                value={formData.categoryId}
                onChange={handleChange}
                className="w-full h-9 sm:h-10 px-2 sm:px-3 rounded-md border border-input bg-background text-xs sm:text-sm"
                required
              >
                <option value="">Catégorie</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>{cat.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs sm:text-sm font-medium mb-1">Prix (€) *</label>
              <Input
                name="price"
                type="number"
                step="0.01"
                min="0"
                value={formData.price}
                onChange={handleChange}
                placeholder="12.50"
                required
                className="h-9 sm:h-10 text-xs sm:text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs sm:text-sm font-medium mb-1">Nom *</label>
            <Input
              name="name"
              value={formData.name}
              onChange={handleChange}
              placeholder="Pizza Margherita"
              required
              className="h-9 sm:h-10 text-xs sm:text-sm"
            />
          </div>

          <div>
            <label className="block text-xs sm:text-sm font-medium mb-1">Description</label>
            <textarea
              name="description"
              value={formData.description}
              onChange={handleChange}
              placeholder="Tomate, mozzarella, basilic frais"
              className="w-full px-2 sm:px-3 py-2 rounded-md border border-input bg-background text-xs sm:text-sm resize-none"
              rows={2}
            />
          </div>

          {/* Availability & Composable toggles */}
          <div className="flex flex-wrap gap-3 sm:gap-4">
            <label className="flex items-center gap-2 cursor-pointer touch-target">
              <input
                type="checkbox"
                name="isAvailable"
                checked={formData.isAvailable}
                onChange={handleChange}
                className="w-4 h-4 rounded border-input"
              />
              <span className="text-xs sm:text-sm">Disponible</span>
            </label>

            <label className="flex items-center gap-1.5 sm:gap-2 cursor-pointer touch-target">
              <input
                type="checkbox"
                name="isComposable"
                checked={formData.isComposable}
                onChange={handleChange}
                className="w-4 h-4 rounded border-input"
              />
              <ChefHat className="w-4 h-4 text-primary" />
              <span className="text-xs sm:text-sm">À composer</span>
            </label>
          </div>

          {/* Composable product options */}
          {formData.isComposable && (
            <div className="space-y-4 p-4 rounded-xl bg-muted/30 border border-border">
              <div className="flex items-center gap-2 text-sm font-medium">
                <ChefHat className="w-4 h-4 text-primary" />
                Options de composition
              </div>

              {/* Ingrédients */}
              <div>
                <label className="block text-sm font-medium mb-2">Ingrédients disponibles</label>
                <div className="flex flex-wrap gap-2 mb-2">
                  {COMMON_INGREDIENTS.map((ingredient) => (
                    <button
                      key={ingredient}
                      type="button"
                      onClick={() => toggleIngredient(ingredient)}
                      className={cn(
                        'px-3 py-1.5 text-xs font-medium rounded-full transition-colors',
                        selectedIngredients.includes(ingredient)
                          ? 'bg-emerald-500 text-white'
                          : 'bg-muted border border-border hover:border-emerald-500/50'
                      )}
                    >
                      {ingredient}
                    </button>
                  ))}
                </div>
                {/* Custom ingredient input */}
                <div className="flex gap-2">
                  <Input
                    value={customIngredient}
                    onChange={(e) => setCustomIngredient(e.target.value)}
                    placeholder="Ajouter un ingrédient..."
                    className="flex-1 h-8 text-sm"
                    onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addCustomIngredient())}
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={addCustomIngredient}
                    className="h-8"
                  >
                    <Plus className="w-4 h-4" />
                  </Button>
                </div>
                {/* Custom selected ingredients */}
                {selectedIngredients.filter((i) => !COMMON_INGREDIENTS.includes(i)).length > 0 && (
                  <div className="flex flex-wrap gap-2 mt-2">
                    {selectedIngredients.filter((i) => !COMMON_INGREDIENTS.includes(i)).map((ingredient) => (
                      <span
                        key={ingredient}
                        className="flex items-center gap-1 px-2 py-1 text-xs bg-emerald-500 text-white rounded-full"
                      >
                        {ingredient}
                        <button
                          type="button"
                          onClick={() => toggleIngredient(ingredient)}
                          className="hover:bg-white/20 rounded-full p-0.5"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Sauces */}
              <div>
                <label className="block text-sm font-medium mb-2">Sauces disponibles</label>
                <div className="flex flex-wrap gap-2 mb-2">
                  {COMMON_SAUCES.map((sauce) => (
                    <button
                      key={sauce}
                      type="button"
                      onClick={() => toggleSauce(sauce)}
                      className={cn(
                        'px-3 py-1.5 text-xs font-medium rounded-full transition-colors',
                        selectedSauces.includes(sauce)
                          ? 'bg-amber-500 text-white'
                          : 'bg-muted border border-border hover:border-amber-500/50'
                      )}
                    >
                      {sauce}
                    </button>
                  ))}
                </div>
                {/* Custom sauce input */}
                <div className="flex gap-2">
                  <Input
                    value={customSauce}
                    onChange={(e) => setCustomSauce(e.target.value)}
                    placeholder="Ajouter une sauce..."
                    className="flex-1 h-8 text-sm"
                    onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addCustomSauce())}
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={addCustomSauce}
                    className="h-8"
                  >
                    <Plus className="w-4 h-4" />
                  </Button>
                </div>
                {/* Custom selected sauces */}
                {selectedSauces.filter((s) => !COMMON_SAUCES.includes(s)).length > 0 && (
                  <div className="flex flex-wrap gap-2 mt-2">
                    {selectedSauces.filter((s) => !COMMON_SAUCES.includes(s)).map((sauce) => (
                      <span
                        key={sauce}
                        className="flex items-center gap-1 px-2 py-1 text-xs bg-amber-500 text-white rounded-full"
                      >
                        {sauce}
                        <button
                          type="button"
                          onClick={() => toggleSauce(sauce)}
                          className="hover:bg-white/20 rounded-full p-0.5"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <p className="text-xs text-muted-foreground">
                Le chatbot proposera ces options aux clients lors de la commande de ce produit.
              </p>
            </div>
          )}

          {/* Stock ingredients (optional BETA feature) */}
          <div className="space-y-3 pt-4 border-t">
            <button
              type="button"
              onClick={() => setStockIngredientsExpanded(!stockIngredientsExpanded)}
              className="flex items-center gap-2 w-full text-left text-sm font-medium hover:text-primary transition-colors"
            >
              <Package className="w-4 h-4" />
              <span>Ingrédients Stock (optionnel)</span>
              <span className="px-1.5 py-0.5 bg-primary/10 text-primary text-[10px] font-bold rounded border border-primary/20">
                BETA
              </span>
              {stockIngredientsExpanded ? (
                <ChevronUp className="w-4 h-4 ml-auto" />
              ) : (
                <ChevronDown className="w-4 h-4 ml-auto" />
              )}
            </button>

            {stockIngredientsExpanded && (
              <div className="space-y-3 pl-6">
                {stockItems.length === 0 ? (
                  <div className="p-4 bg-muted/50 rounded-lg text-center">
                    <Package className="w-8 h-8 mx-auto mb-2 text-muted-foreground/50" />
                    <p className="text-sm text-muted-foreground mb-1">
                      Aucun ingrédient de stock disponible
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Créez d'abord des articles dans <strong>Stock</strong> pour les lier à vos plats
                    </p>
                  </div>
                ) : (
                  <>
                    <p className="text-xs text-muted-foreground">
                      Liez ce plat aux ingrédients de votre stock pour suivre automatiquement les quantités.
                    </p>

                    {/* Selected stock ingredients */}
                    {selectedStockIngredients.length > 0 && (
                    <div className="space-y-2">
                      {selectedStockIngredients.map((ing) => (
                        <div
                          key={ing.stockItemId}
                          className="flex items-center gap-2 p-2 bg-muted/50 rounded-lg"
                        >
                          <span className="flex-1 text-sm">{ing.name}</span>
                          <Input
                            type="number"
                            step="0.01"
                            min="0"
                            value={ing.quantityNeeded}
                            onChange={(e) =>
                              updateIngredientQuantity(ing.stockItemId, e.target.value)
                            }
                            className="w-20 h-8 text-sm"
                          />
                          <span className="text-xs text-muted-foreground w-12">
                            {ing.unit}
                          </span>
                          <button
                            type="button"
                            onClick={() => removeStockIngredient(ing.stockItemId)}
                            className="p-1.5 hover:bg-destructive/10 rounded-lg transition-colors"
                          >
                            <X className="w-4 h-4 text-destructive" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Available stock items */}
                  <div className="space-y-2">
                    <label className="text-xs font-medium text-muted-foreground">
                      Ajouter un ingrédient :
                    </label>
                    <div className="grid grid-cols-2 gap-2 max-h-40 overflow-y-auto">
                      {stockItems
                        .filter(
                          (item) =>
                            !selectedStockIngredients.find(
                              (si) => si.stockItemId === item.id
                            )
                        )
                        .map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => addStockIngredient(item)}
                            className="flex items-center gap-2 p-2 text-left text-sm bg-card border border-border rounded-lg hover:bg-muted/50 transition-colors"
                          >
                            <Package className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                            <span className="truncate">{item.name}</span>
                          </button>
                        ))}
                    </div>
                  </div>
                  </>
                )}
              </div>
            )}
          </div>

          {error && (
            <div className="p-3 text-sm text-destructive bg-destructive/10 rounded-md">
              {error}
            </div>
          )}

          <div className="flex gap-2 justify-end pt-2">
            <Button type="button" variant="outline" onClick={onClose} className="h-9 sm:h-10 text-xs sm:text-sm">
              Annuler
            </Button>
            <Button type="submit" disabled={loading} className="h-9 sm:h-10 text-xs sm:text-sm">
              {loading && <LoadingSpinner size="sm" className="mr-2" />}
              {isEditing ? 'Enregistrer' : 'Ajouter'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default AddItemModal;
