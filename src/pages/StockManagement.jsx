import { useState, useEffect } from 'react';
import {
  Package,
  Plus,
  Search,
  AlertTriangle,
  Edit2,
  Trash2,
  X,
  CheckCircle2,
  RefreshCcw,
  Sparkles,
  Settings2,
  Check,
} from 'lucide-react';
import * as stockApi from '../api/stock';
import { cn } from '../utils/cn';

const StockPage = () => {
  const [stocks, setStocks] = useState([]);
  const [filteredStocks, setFilteredStocks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showLowStockOnly, setShowLowStockOnly] = useState(false);
  const [selectedStock, setSelectedStock] = useState(null);
  const [showConfigModal, setShowConfigModal] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showAllSuggestions, setShowAllSuggestions] = useState(false);

  useEffect(() => {
    fetchStocks();
  }, []);

  useEffect(() => {
    filterStocks();
  }, [stocks, searchQuery, showLowStockOnly]);

  const fetchStocks = async () => {
    try {
      setLoading(true);
      const data = await stockApi.getStocks();
      // Backend returns {configured, suggested, total} - combine into single array
      const allStocks = [
        ...(data.configured || []),
        ...(data.suggested || [])
      ];
      setStocks(allStocks);
    } catch (error) {
      console.error('Error fetching stocks:', error);
      setStocks([]); // Ensure stocks is always an array on error
    } finally {
      setLoading(false);
    }
  };

  const handleSync = async () => {
    try {
      setSyncing(true);
      await stockApi.syncStocks();
      await fetchStocks();
    } catch (error) {
      console.error('Error syncing stocks:', error);
    } finally {
      setSyncing(false);
    }
  };

  const filterStocks = () => {
    let filtered = [...(Array.isArray(stocks) ? stocks : [])];

    if (searchQuery) {
      filtered = filtered.filter((stock) =>
        stock.ingredientName.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    if (showLowStockOnly) {
      filtered = filtered.filter(
        (stock) =>
          stock.isConfigured &&
          stock.lowStockThreshold &&
          stock.quantity <= stock.lowStockThreshold
      );
    }

    setFilteredStocks(filtered);
  };

  const handleDeleteStock = async (id) => {
    if (!confirm('Supprimer cet ingrédient du stock ?')) return;
    try {
      await stockApi.deleteStock(id);
      await fetchStocks();
    } catch (error) {
      console.error('Error deleting stock:', error);
    }
  };

  const handleConfigureStock = (stock) => {
    setSelectedStock(stock);
    setShowConfigModal(true);
  };

  const getStockStatus = (stock) => {
    if (!stock.isConfigured || !stock.lowStockThreshold) return 'ok';
    if (stock.quantity === 0) return 'out';
    if (stock.quantity <= stock.lowStockThreshold) return 'low';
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

  const configuredStocks = filteredStocks.filter((s) => s.isConfigured && s.isActive);
  const suggestedStocks = filteredStocks.filter((s) => !s.isConfigured && s.isActive);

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

  const lowStockCount = configuredStocks.filter(s => getStockStatus(s) === 'low' || getStockStatus(s) === 'out').length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Gestion de Stock</h1>
          <p className="text-muted-foreground text-sm mt-1">
            Gestion intelligente des ingrédients avec synchronisation automatique
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={handleSync}
            disabled={syncing}
            className="flex items-center gap-2 px-4 py-2.5 bg-card border border-border rounded-xl hover:bg-muted transition-colors disabled:opacity-50"
          >
            <RefreshCcw className={cn('w-4 h-4', syncing && 'animate-spin')} />
            {syncing ? 'Sync...' : 'Sync'}
          </button>
          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-2 px-4 py-2.5 bg-primary text-white rounded-xl hover:bg-primary/90 transition-colors"
          >
            <Plus className="w-4 h-4" />
            Ingrédient
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 bg-card border border-border rounded-xl">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-primary/10 rounded-lg">
              <CheckCircle2 className="w-5 h-5 text-primary" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Configurés</p>
              <p className="text-2xl font-bold">{configuredStocks.length}</p>
            </div>
          </div>
        </div>

        <div className="p-4 bg-card border border-border rounded-xl">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-amber-500/10 rounded-lg">
              <Sparkles className="w-5 h-5 text-amber-500" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Suggestions</p>
              <p className="text-2xl font-bold text-amber-600">{suggestedStocks.length}</p>
            </div>
          </div>
        </div>

        <div className="p-4 bg-card border border-border rounded-xl">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-red-500/10 rounded-lg">
              <AlertTriangle className="w-5 h-5 text-red-500" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Stock faible</p>
              <p className="text-2xl font-bold text-red-600">{lowStockCount}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            type="text"
            placeholder="Rechercher un ingrédient..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-card border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/30"
          />
        </div>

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

      {/* Suggestions Section */}
      {suggestedStocks.length > 0 && !showLowStockOnly && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-amber-500" />
            <h2 className="text-lg font-semibold">Suggestions intelligentes</h2>
            <span className="text-xs text-muted-foreground">
              ({suggestedStocks.length} ingrédients détectés)
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {suggestedStocks.slice(0, showAllSuggestions ? undefined : 6).map((stock) => (
              <div
                key={stock.id}
                className="p-4 bg-gradient-to-br from-amber-200 to-orange-200 border border-amber-400 rounded-xl hover:shadow-md transition-shadow"
              >
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <h3 className="font-semibold text-gray-900">{stock.ingredientName}</h3>
                    <p className="text-xs text-gray-700 mt-1">
                      Utilisé dans {stock.usageCount} article{stock.usageCount > 1 ? 's' : ''}
                    </p>
                  </div>
                  <button
                    onClick={() => handleConfigureStock(stock)}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-600 text-white text-sm rounded-lg hover:bg-amber-700 transition-colors shadow-sm"
                  >
                    <Settings2 className="w-3.5 h-3.5" />
                    Configurer
                  </button>
                </div>
              </div>
            ))}
          </div>

          {suggestedStocks.length > 6 && (
            <button
              onClick={() => setShowAllSuggestions(!showAllSuggestions)}
              className="w-full py-2.5 text-sm text-amber-700 font-medium bg-amber-100 hover:bg-amber-200 rounded-xl border border-amber-300 transition-colors"
            >
              {showAllSuggestions
                ? 'Masquer les suggestions'
                : `+${suggestedStocks.length - 6} autres suggestions`}
            </button>
          )}
        </div>
      )}

      {/* Configured Stocks Section */}
      <div className="space-y-3">
        <h2 className="text-lg font-semibold flex items-center gap-2">
          <Package className="w-5 h-5" />
          Stocks configurés
        </h2>

        {configuredStocks.length === 0 ? (
          <div className="text-center py-12 bg-card border border-border rounded-xl">
            <Package className="w-16 h-16 text-muted-foreground/30 mx-auto mb-4" />
            <h3 className="font-semibold text-lg mb-2">Aucun stock configuré</h3>
            <p className="text-muted-foreground text-sm">
              Configurez les suggestions ci-dessus ou ajoutez manuellement un ingrédient
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {configuredStocks.map((stock) => {
              const status = getStockStatus(stock);
              const stockColor = getStockColor(status);

              return (
                <div
                  key={stock.id}
                  className="p-4 bg-card border border-border rounded-xl hover:shadow-md transition-shadow"
                >
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex-1">
                      <h3 className="font-semibold text-lg">{stock.ingredientName}</h3>
                      {stock.notes && (
                        <p className="text-xs text-muted-foreground mt-1">{stock.notes}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => handleConfigureStock(stock)}
                        className="p-2 hover:bg-muted rounded-lg transition-colors"
                        title="Modifier"
                      >
                        <Edit2 className="w-4 h-4 text-muted-foreground" />
                      </button>
                      <button
                        onClick={() => handleDeleteStock(stock.id)}
                        className="p-2 hover:bg-red-50 rounded-lg transition-colors"
                        title="Supprimer"
                      >
                        <Trash2 className="w-4 h-4 text-red-500" />
                      </button>
                    </div>
                  </div>

                  <div className={cn('p-3 rounded-lg border', stockColor)}>
                    <div className="flex items-baseline gap-2">
                      <span className="text-2xl font-bold">{stock.quantity}</span>
                      <span className="text-sm font-medium">{stock.unit}</span>
                    </div>
                    {stock.lowStockThreshold && (
                      <p className="text-xs mt-1">
                        Seuil: {stock.lowStockThreshold} {stock.unit}
                      </p>
                    )}
                    {status === 'out' && (
                      <p className="text-xs mt-1 font-semibold">Rupture de stock</p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Modals */}
      {showConfigModal && selectedStock && (
        <ConfigStockModal
          stock={selectedStock}
          onClose={() => {
            setShowConfigModal(false);
            setSelectedStock(null);
          }}
          onSuccess={fetchStocks}
        />
      )}

      {showAddModal && (
        <AddStockModal onClose={() => setShowAddModal(false)} onSuccess={fetchStocks} />
      )}
    </div>
  );
};

// Configure/Edit Stock Modal
const ConfigStockModal = ({ stock, onClose, onSuccess }) => {
  const [formData, setFormData] = useState({
    quantity: stock.quantity || 0,
    unit: stock.unit || 'unités',
    lowStockThreshold: stock.lowStockThreshold || '',
    notes: stock.notes || '',
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await stockApi.updateStock(stock.id, {
        ...formData,
        quantity: parseFloat(formData.quantity) || 0,
        lowStockThreshold: formData.lowStockThreshold ? parseFloat(formData.lowStockThreshold) : null,
        isConfigured: true,
      });
      onSuccess();
      onClose();
    } catch (error) {
      console.error('Error updating stock:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-card rounded-2xl max-w-md w-full">
        <div className="p-6 border-b border-border flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold">Configurer le stock</h2>
            <p className="text-sm text-muted-foreground mt-1">{stock.ingredientName}</p>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-muted rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2">Quantité actuelle *</label>
            <input
              type="number"
              step="0.01"
              required
              value={formData.quantity}
              onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
              className="w-full px-4 py-2.5 bg-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/30"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Unité *</label>
            <select
              required
              value={formData.unit}
              onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
              className="w-full px-4 py-2.5 bg-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/30"
            >
              <option value="unités">unités</option>
              <option value="kg">kg</option>
              <option value="g">g</option>
              <option value="L">L</option>
              <option value="mL">mL</option>
              <option value="boîte">boîte</option>
              <option value="sachet">sachet</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">
              Seuil d'alerte (optionnel)
            </label>
            <input
              type="number"
              step="0.01"
              value={formData.lowStockThreshold}
              onChange={(e) =>
                setFormData({ ...formData, lowStockThreshold: e.target.value })
              }
              className="w-full px-4 py-2.5 bg-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/30"
              placeholder="Recevoir une alerte quand le stock est bas"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Notes (optionnel)</label>
            <textarea
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              rows={3}
              className="w-full px-4 py-2.5 bg-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/30 resize-none"
              placeholder="Ex: Fournisseur, informations additionnelles..."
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

// Add Custom Stock Modal
const AddStockModal = ({ onClose, onSuccess }) => {
  const [formData, setFormData] = useState({
    ingredientName: '',
    quantity: 0,
    unit: 'unités',
    lowStockThreshold: '',
    notes: '',
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await stockApi.createStock({
        ...formData,
        quantity: parseFloat(formData.quantity) || 0,
        lowStockThreshold: formData.lowStockThreshold ? parseFloat(formData.lowStockThreshold) : null,
      });
      onSuccess();
      onClose();
    } catch (error) {
      console.error('Error creating stock:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-card rounded-2xl max-w-md w-full">
        <div className="p-6 border-b border-border flex items-center justify-between">
          <h2 className="text-xl font-bold">Ajouter un ingrédient personnalisé</h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-muted rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2">Nom de l'ingrédient *</label>
            <input
              type="text"
              required
              value={formData.ingredientName}
              onChange={(e) => setFormData({ ...formData, ingredientName: e.target.value })}
              className="w-full px-4 py-2.5 bg-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/30"
              placeholder="Ex: Sauce spéciale"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Quantité actuelle *</label>
            <input
              type="number"
              step="0.01"
              required
              value={formData.quantity}
              onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
              className="w-full px-4 py-2.5 bg-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/30"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Unité *</label>
            <select
              required
              value={formData.unit}
              onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
              className="w-full px-4 py-2.5 bg-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/30"
            >
              <option value="unités">unités</option>
              <option value="kg">kg</option>
              <option value="g">g</option>
              <option value="L">L</option>
              <option value="mL">mL</option>
              <option value="boîte">boîte</option>
              <option value="sachet">sachet</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">
              Seuil d'alerte (optionnel)
            </label>
            <input
              type="number"
              step="0.01"
              value={formData.lowStockThreshold}
              onChange={(e) =>
                setFormData({ ...formData, lowStockThreshold: e.target.value })
              }
              className="w-full px-4 py-2.5 bg-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/30"
              placeholder="Recevoir une alerte quand le stock est bas"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Notes (optionnel)</label>
            <textarea
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              rows={3}
              className="w-full px-4 py-2.5 bg-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/30 resize-none"
              placeholder="Ex: Fournisseur, informations additionnelles..."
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
              {loading ? 'Création...' : 'Ajouter'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default StockPage;
