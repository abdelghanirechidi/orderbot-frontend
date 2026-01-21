import { useState, useEffect } from 'react';
import {
  Package,
  Plus,
  Search,
  AlertTriangle,
  TrendingUp,
  TrendingDown,
  Edit2,
  Trash2,
  History,
  Filter,
  X,
  ChevronDown,
  DollarSign,
  CheckCircle2,
  ArrowUpRight,
  ArrowDownRight,
  RotateCcw,
} from 'lucide-react';
import * as stockApi from '../api/stock';
import { cn } from '../utils/cn';

const StockPage = () => {
  const [stockItems, setStockItems] = useState([]);
  const [filteredItems, setFilteredItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [showLowStockOnly, setShowLowStockOnly] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showMovementModal, setShowMovementModal] = useState(false);
  const [showHistoryModal, setShowHistoryModal] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    filterItems();
  }, [stockItems, searchQuery, selectedCategory, showLowStockOnly]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [items, cats, statistics] = await Promise.all([
        stockApi.getStockItems(),
        stockApi.getStockCategories(),
        stockApi.getStockStats(),
      ]);
      setStockItems(items);
      setCategories(cats);
      setStats(statistics);
    } catch (error) {
      console.error('Error fetching stock data:', error);
    } finally {
      setLoading(false);
    }
  };

  const filterItems = () => {
    let filtered = [...stockItems];

    // Filter by search query
    if (searchQuery) {
      filtered = filtered.filter((item) =>
        item.name.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    // Filter by category
    if (selectedCategory !== 'all') {
      filtered = filtered.filter((item) => item.category === selectedCategory);
    }

    // Filter by low stock
    if (showLowStockOnly) {
      filtered = filtered.filter((item) => item.currentQuantity <= item.minQuantity);
    }

    setFilteredItems(filtered);
  };

  const handleAddMovement = async (data) => {
    try {
      await stockApi.addStockMovement(data);
      await fetchData();
      setShowMovementModal(false);
      setSelectedItem(null);
    } catch (error) {
      console.error('Error adding movement:', error);
    }
  };

  const handleDeleteItem = async (id) => {
    if (!confirm('Supprimer cet article du stock ?')) return;
    try {
      await stockApi.deleteStockItem(id);
      await fetchData();
    } catch (error) {
      console.error('Error deleting item:', error);
    }
  };

  const getStockStatus = (item) => {
    if (item.currentQuantity === 0) return 'out';
    if (item.currentQuantity <= item.minQuantity) return 'low';
    return 'ok';
  };

  const getStockColor = (status) => {
    switch (status) {
      case 'out':
        return 'text-red-600 bg-red-50 border-red-200';
      case 'low':
        return 'text-amber-600 bg-amber-50 border-amber-200';
      default:
        return 'text-emerald-600 bg-emerald-50 border-emerald-200';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <Package className="w-12 h-12 text-primary animate-pulse mx-auto mb-4" />
          <p className="text-muted-foreground">Chargement du stock...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header with BETA badge */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold">Gestion de Stock</h1>
            <span className="px-2.5 py-1 bg-primary/10 text-primary text-xs font-bold rounded-full border border-primary/20">
              BETA
            </span>
          </div>
          <p className="text-muted-foreground text-sm mt-1">
            Suivez vos ingrédients et optimisez vos approvisionnements
          </p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-2 px-4 py-2.5 bg-primary text-white rounded-xl hover:bg-primary/90 transition-colors"
        >
          <Plus className="w-4 h-4" />
          Nouvel article
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 bg-card border border-border rounded-xl">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-primary/10 rounded-lg">
              <Package className="w-5 h-5 text-primary" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Articles totaux</p>
              <p className="text-2xl font-bold">{stats?.totalItems || 0}</p>
            </div>
          </div>
        </div>

        <div className="p-4 bg-card border border-border rounded-xl">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-amber-500/10 rounded-lg">
              <AlertTriangle className="w-5 h-5 text-amber-500" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Stock faible</p>
              <p className="text-2xl font-bold text-amber-600">{stats?.lowStockCount || 0}</p>
            </div>
          </div>
        </div>

        <div className="p-4 bg-card border border-border rounded-xl">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-red-500/10 rounded-lg">
              <X className="w-5 h-5 text-red-500" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Rupture</p>
              <p className="text-2xl font-bold text-red-600">{stats?.outOfStockCount || 0}</p>
            </div>
          </div>
        </div>

        <div className="p-4 bg-card border border-border rounded-xl">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-emerald-500/10 rounded-lg">
              <DollarSign className="w-5 h-5 text-emerald-500" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Valeur totale</p>
              <p className="text-2xl font-bold text-emerald-600">{stats?.totalValue || '0.00'}€</p>
            </div>
          </div>
        </div>
      </div>

      {/* Filters and Search */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            type="text"
            placeholder="Rechercher un article..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-card border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/30"
          />
        </div>

        <select
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
          className="px-4 py-2.5 bg-card border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/30"
        >
          <option value="all">Toutes catégories</option>
          {categories.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>

        <button
          onClick={() => setShowLowStockOnly(!showLowStockOnly)}
          className={cn(
            'flex items-center gap-2 px-4 py-2.5 rounded-xl border transition-colors',
            showLowStockOnly
              ? 'bg-amber-500 text-white border-amber-500'
              : 'bg-card border-border hover:bg-muted/50'
          )}
        >
          <AlertTriangle className="w-4 h-4" />
          Stock faible
        </button>
      </div>

      {/* Stock Items Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredItems.map((item) => {
          const status = getStockStatus(item);
          const stockColor = getStockColor(status);

          return (
            <div
              key={item.id}
              className="p-4 bg-card border border-border rounded-xl hover:shadow-md transition-shadow"
            >
              {/* Header */}
              <div className="flex items-start justify-between mb-3">
                <div className="flex-1">
                  <h3 className="font-semibold text-lg">{item.name}</h3>
                  <p className="text-sm text-muted-foreground">{item.category}</p>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => {
                      setSelectedItem(item);
                      setShowHistoryModal(true);
                    }}
                    className="p-2 hover:bg-muted rounded-lg transition-colors"
                    title="Historique"
                  >
                    <History className="w-4 h-4 text-muted-foreground" />
                  </button>
                  <button
                    onClick={() => {
                      setSelectedItem(item);
                      setShowEditModal(true);
                    }}
                    className="p-2 hover:bg-muted rounded-lg transition-colors"
                    title="Modifier"
                  >
                    <Edit2 className="w-4 h-4 text-muted-foreground" />
                  </button>
                  <button
                    onClick={() => handleDeleteItem(item.id)}
                    className="p-2 hover:bg-red-50 rounded-lg transition-colors"
                    title="Supprimer"
                  >
                    <Trash2 className="w-4 h-4 text-red-500" />
                  </button>
                </div>
              </div>

              {/* Stock Info */}
              <div className={cn('p-3 rounded-lg border mb-3', stockColor)}>
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl font-bold">
                    {item.currentQuantity}
                  </span>
                  <span className="text-sm font-medium">{item.unit}</span>
                </div>
                {status === 'low' && (
                  <p className="text-xs mt-1">
                    Min: {item.minQuantity} {item.unit}
                  </p>
                )}
                {status === 'out' && (
                  <p className="text-xs mt-1 font-semibold">Rupture de stock</p>
                )}
              </div>

              {/* Actions */}
              <div className="grid grid-cols-3 gap-2">
                <button
                  onClick={() => {
                    setSelectedItem(item);
                    setShowMovementModal({ type: 'IN', item });
                  }}
                  className="flex items-center justify-center gap-1.5 px-3 py-2 bg-emerald-500/10 text-emerald-600 rounded-lg hover:bg-emerald-500/20 transition-colors text-sm font-medium"
                >
                  <ArrowDownRight className="w-3.5 h-3.5" />
                  Entrée
                </button>
                <button
                  onClick={() => {
                    setSelectedItem(item);
                    setShowMovementModal({ type: 'OUT', item });
                  }}
                  className="flex items-center justify-center gap-1.5 px-3 py-2 bg-red-500/10 text-red-600 rounded-lg hover:bg-red-500/20 transition-colors text-sm font-medium"
                >
                  <ArrowUpRight className="w-3.5 h-3.5" />
                  Sortie
                </button>
                <button
                  onClick={() => {
                    setSelectedItem(item);
                    setShowMovementModal({ type: 'ADJUSTMENT', item });
                  }}
                  className="flex items-center justify-center gap-1.5 px-3 py-2 bg-primary/10 text-primary rounded-lg hover:bg-primary/20 transition-colors text-sm font-medium"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Ajust.
                </button>
              </div>

              {/* Additional Info */}
              {item.supplier && (
                <p className="text-xs text-muted-foreground mt-2">
                  Fournisseur: {item.supplier}
                </p>
              )}
            </div>
          );
        })}
      </div>

      {filteredItems.length === 0 && (
        <div className="text-center py-12">
          <Package className="w-16 h-16 text-muted-foreground/30 mx-auto mb-4" />
          <h3 className="font-semibold text-lg mb-2">Aucun article</h3>
          <p className="text-muted-foreground">
            {searchQuery || selectedCategory !== 'all' || showLowStockOnly
              ? 'Aucun article ne correspond aux filtres'
              : 'Commencez par ajouter un article'}
          </p>
        </div>
      )}

      {/* Modals */}
      {showAddModal && (
        <AddStockModal
          onClose={() => setShowAddModal(false)}
          onSuccess={fetchData}
          categories={categories}
        />
      )}

      {showEditModal && selectedItem && (
        <EditStockModal
          item={selectedItem}
          onClose={() => {
            setShowEditModal(false);
            setSelectedItem(null);
          }}
          onSuccess={fetchData}
          categories={categories}
        />
      )}

      {showMovementModal && (
        <MovementModal
          type={showMovementModal.type}
          item={showMovementModal.item}
          onClose={() => {
            setShowMovementModal(false);
            setSelectedItem(null);
          }}
          onSubmit={handleAddMovement}
        />
      )}

      {showHistoryModal && selectedItem && (
        <HistoryModal
          item={selectedItem}
          onClose={() => {
            setShowHistoryModal(false);
            setSelectedItem(null);
          }}
        />
      )}
    </div>
  );
};

// Add Stock Modal Component
const AddStockModal = ({ onClose, onSuccess, categories }) => {
  const [formData, setFormData] = useState({
    name: '',
    category: '',
    unit: '',
    currentQuantity: 0,
    minQuantity: 0,
    maxQuantity: '',
    unitCost: '',
    supplier: '',
    notes: '',
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await stockApi.createStockItem({
        ...formData,
        currentQuantity: parseFloat(formData.currentQuantity) || 0,
        minQuantity: parseFloat(formData.minQuantity) || 0,
        maxQuantity: formData.maxQuantity ? parseFloat(formData.maxQuantity) : null,
        unitCost: formData.unitCost ? parseFloat(formData.unitCost) : null,
      });
      onSuccess();
      onClose();
    } catch (error) {
      console.error('Error creating stock item:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-card rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-card border-b border-border p-6 flex items-center justify-between">
          <h2 className="text-xl font-bold">Nouvel article de stock</h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-muted rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-2">
                Nom de l'article *
              </label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-4 py-2.5 bg-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/30"
                placeholder="Ex: Tomates"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Catégorie *</label>
              <input
                type="text"
                required
                list="categories"
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                className="w-full px-4 py-2.5 bg-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/30"
                placeholder="Ex: Légumes"
              />
              <datalist id="categories">
                {categories.map((cat) => (
                  <option key={cat} value={cat} />
                ))}
              </datalist>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Unité *</label>
              <select
                required
                value={formData.unit}
                onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                className="w-full px-4 py-2.5 bg-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/30"
              >
                <option value="">Sélectionner...</option>
                <option value="kg">kg</option>
                <option value="g">g</option>
                <option value="L">L</option>
                <option value="mL">mL</option>
                <option value="unité">unité</option>
                <option value="boîte">boîte</option>
                <option value="sachet">sachet</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">
                Quantité actuelle
              </label>
              <input
                type="number"
                step="0.01"
                value={formData.currentQuantity}
                onChange={(e) =>
                  setFormData({ ...formData, currentQuantity: e.target.value })
                }
                className="w-full px-4 py-2.5 bg-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">
                Quantité min (alerte)
              </label>
              <input
                type="number"
                step="0.01"
                value={formData.minQuantity}
                onChange={(e) =>
                  setFormData({ ...formData, minQuantity: e.target.value })
                }
                className="w-full px-4 py-2.5 bg-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">
                Quantité max
              </label>
              <input
                type="number"
                step="0.01"
                value={formData.maxQuantity}
                onChange={(e) =>
                  setFormData({ ...formData, maxQuantity: e.target.value })
                }
                className="w-full px-4 py-2.5 bg-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">
                Coût unitaire (€)
              </label>
              <input
                type="number"
                step="0.01"
                value={formData.unitCost}
                onChange={(e) =>
                  setFormData({ ...formData, unitCost: e.target.value })
                }
                className="w-full px-4 py-2.5 bg-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Fournisseur</label>
              <input
                type="text"
                value={formData.supplier}
                onChange={(e) =>
                  setFormData({ ...formData, supplier: e.target.value })
                }
                className="w-full px-4 py-2.5 bg-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/30"
                placeholder="Ex: Metro"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Notes</label>
            <textarea
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              rows={3}
              className="w-full px-4 py-2.5 bg-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/30 resize-none"
              placeholder="Notes additionnelles..."
            />
          </div>

          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2.5 border border-border rounded-xl hover:bg-muted transition-colors"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 px-4 py-2.5 bg-primary text-white rounded-xl hover:bg-primary/90 transition-colors disabled:opacity-50"
            >
              {loading ? 'Création...' : 'Créer l\'article'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// Edit Stock Modal (similar to Add)
const EditStockModal = ({ item, onClose, onSuccess, categories }) => {
  const [formData, setFormData] = useState({
    name: item.name,
    category: item.category,
    unit: item.unit,
    minQuantity: item.minQuantity,
    maxQuantity: item.maxQuantity || '',
    unitCost: item.unitCost || '',
    supplier: item.supplier || '',
    notes: item.notes || '',
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await stockApi.updateStockItem(item.id, {
        ...formData,
        minQuantity: parseFloat(formData.minQuantity) || 0,
        maxQuantity: formData.maxQuantity ? parseFloat(formData.maxQuantity) : null,
        unitCost: formData.unitCost ? parseFloat(formData.unitCost) : null,
      });
      onSuccess();
      onClose();
    } catch (error) {
      console.error('Error updating stock item:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-card rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-card border-b border-border p-6 flex items-center justify-between">
          <h2 className="text-xl font-bold">Modifier l'article</h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-muted rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-2">Nom de l'article *</label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-4 py-2.5 bg-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Catégorie *</label>
              <input
                type="text"
                required
                list="categories"
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                className="w-full px-4 py-2.5 bg-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Unité *</label>
              <input
                type="text"
                required
                value={formData.unit}
                onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                className="w-full px-4 py-2.5 bg-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Quantité min</label>
              <input
                type="number"
                step="0.01"
                value={formData.minQuantity}
                onChange={(e) => setFormData({ ...formData, minQuantity: e.target.value })}
                className="w-full px-4 py-2.5 bg-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Quantité max</label>
              <input
                type="number"
                step="0.01"
                value={formData.maxQuantity}
                onChange={(e) => setFormData({ ...formData, maxQuantity: e.target.value })}
                className="w-full px-4 py-2.5 bg-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Coût unitaire (€)</label>
              <input
                type="number"
                step="0.01"
                value={formData.unitCost}
                onChange={(e) => setFormData({ ...formData, unitCost: e.target.value })}
                className="w-full px-4 py-2.5 bg-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Fournisseur</label>
              <input
                type="text"
                value={formData.supplier}
                onChange={(e) => setFormData({ ...formData, supplier: e.target.value })}
                className="w-full px-4 py-2.5 bg-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Notes</label>
            <textarea
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              rows={3}
              className="w-full px-4 py-2.5 bg-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/30 resize-none"
            />
          </div>

          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2.5 border border-border rounded-xl hover:bg-muted transition-colors"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 px-4 py-2.5 bg-primary text-white rounded-xl hover:bg-primary/90 transition-colors disabled:opacity-50"
            >
              {loading ? 'Enregistrement...' : 'Enregistrer'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// Movement Modal
const MovementModal = ({ type, item, onClose, onSubmit }) => {
  const [quantity, setQuantity] = useState('');
  const [reason, setReason] = useState('');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);

  const typeConfig = {
    IN: {
      title: 'Entrée de stock',
      color: 'text-emerald-600',
      icon: ArrowDownRight,
    },
    OUT: {
      title: 'Sortie de stock',
      color: 'text-red-600',
      icon: ArrowUpRight,
    },
    ADJUSTMENT: {
      title: 'Ajustement de stock',
      color: 'text-primary',
      icon: RotateCcw,
    },
  };

  const config = typeConfig[type];

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await onSubmit({
        stockItemId: item.id,
        type,
        quantity: parseFloat(quantity),
        reason,
        notes,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-card rounded-2xl max-w-md w-full">
        <div className="p-6 border-b border-border">
          <div className="flex items-center gap-3 mb-2">
            <config.icon className={cn('w-6 h-6', config.color)} />
            <h2 className="text-xl font-bold">{config.title}</h2>
          </div>
          <p className="text-sm text-muted-foreground">
            {item.name} - Stock actuel: {item.currentQuantity} {item.unit}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2">
              {type === 'ADJUSTMENT' ? 'Nouvelle quantité' : 'Quantité'} *
            </label>
            <div className="flex gap-2">
              <input
                type="number"
                step="0.01"
                required
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="flex-1 px-4 py-2.5 bg-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
              <span className="px-4 py-2.5 bg-muted rounded-xl text-sm font-medium">
                {item.unit}
              </span>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Raison</label>
            <input
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full px-4 py-2.5 bg-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/30"
              placeholder="Ex: Livraison, Commande #123..."
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Notes</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
              className="w-full px-4 py-2.5 bg-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/30 resize-none"
            />
          </div>

          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2.5 border border-border rounded-xl hover:bg-muted transition-colors"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 px-4 py-2.5 bg-primary text-white rounded-xl hover:bg-primary/90 transition-colors disabled:opacity-50"
            >
              {loading ? 'Enregistrement...' : 'Valider'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// History Modal
const HistoryModal = ({ item, onClose }) => {
  const [movements, setMovements] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchHistory();
  }, []);

  const fetchHistory = async () => {
    try {
      const data = await stockApi.getStockMovements(item.id);
      setMovements(data);
    } catch (error) {
      console.error('Error fetching history:', error);
    } finally {
      setLoading(false);
    }
  };

  const getMovementIcon = (type) => {
    switch (type) {
      case 'IN':
        return <ArrowDownRight className="w-4 h-4 text-emerald-500" />;
      case 'OUT':
        return <ArrowUpRight className="w-4 h-4 text-red-500" />;
      default:
        return <RotateCcw className="w-4 h-4 text-primary" />;
    }
  };

  const getMovementLabel = (type) => {
    switch (type) {
      case 'IN':
        return 'Entrée';
      case 'OUT':
        return 'Sortie';
      default:
        return 'Ajustement';
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-card rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-hidden flex flex-col">
        <div className="p-6 border-b border-border flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold">Historique des mouvements</h2>
            <p className="text-sm text-muted-foreground mt-1">{item.name}</p>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-muted rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {loading ? (
            <div className="text-center py-8">
              <History className="w-8 h-8 text-muted-foreground animate-pulse mx-auto mb-2" />
              <p className="text-sm text-muted-foreground">Chargement...</p>
            </div>
          ) : movements.length === 0 ? (
            <div className="text-center py-8">
              <History className="w-12 h-12 text-muted-foreground/30 mx-auto mb-2" />
              <p className="text-muted-foreground">Aucun mouvement enregistré</p>
            </div>
          ) : (
            <div className="space-y-3">
              {movements.map((movement) => (
                <div
                  key={movement.id}
                  className="p-4 bg-background border border-border rounded-xl"
                >
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex items-center gap-2">
                      {getMovementIcon(movement.type)}
                      <span className="font-medium">
                        {getMovementLabel(movement.type)}
                      </span>
                    </div>
                    <span className="text-sm text-muted-foreground">
                      {new Date(movement.createdAt).toLocaleDateString('fr-FR', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                  <div className="flex items-baseline gap-2 mb-1">
                    <span className="text-lg font-bold">
                      {movement.type === 'OUT' && '-'}
                      {movement.quantity}
                    </span>
                    <span className="text-sm text-muted-foreground">{item.unit}</span>
                  </div>
                  {movement.reason && (
                    <p className="text-sm text-muted-foreground">{movement.reason}</p>
                  )}
                  {movement.notes && (
                    <p className="text-xs text-muted-foreground mt-1 italic">
                      {movement.notes}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default StockPage;
