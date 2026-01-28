import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, UtensilsCrossed, FolderPlus, Pencil, Trash2, Tv, ExternalLink } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '../components/ui/dialog';
import MenuItemCard from '../components/menu/MenuItemCard';
import AddItemModal from '../components/menu/AddItemModal';
import ConfirmModal from '../components/common/ConfirmModal';
import EmptyState from '../components/common/EmptyState';
import LoadingSpinner from '../components/common/LoadingSpinner';
import useMenuStore from '../stores/menuStore';
import { capitalize } from '../utils/formatters';
import * as menuApi from '../api/menu';

const MenuPage = () => {
  const navigate = useNavigate();
  const {
    items,
    categories,
    isLoading,
    setItems,
    setCategories,
    addItem,
    updateItem,
    deleteItem,
    toggleItemAvailability,
    addCategory,
    updateCategory,
    deleteCategory: deleteCategoryFromStore,
    setLoading,
  } = useMenuStore();

  const [showAddModal, setShowAddModal] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [deleteModal, setDeleteModal] = useState({ open: false, itemId: null, itemName: '' });

  // Category management
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [editCategory, setEditCategory] = useState(null);
  const [categoryName, setCategoryName] = useState('');
  const [categorySubmitting, setCategorySubmitting] = useState(false);
  const [deleteCategoryModal, setDeleteCategoryModal] = useState({ open: false, categoryId: null, categoryName: '', itemsCount: 0 });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [itemsData, categoriesData] = await Promise.all([
        menuApi.getItems(),
        menuApi.getCategories(),
      ]);
      setItems(itemsData.items || itemsData || []);
      setCategories(categoriesData.categories || categoriesData || []);
    } catch (error) {
      console.error('Failed to fetch menu:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitItem = async (data, itemId) => {
    setSubmitting(true);
    try {
      if (itemId) {
        // Mode édition
        const updatedItem = await menuApi.updateItem(itemId, data);
        updateItem(itemId, updatedItem);
        return updatedItem;
      } else {
        // Mode ajout
        const newItem = await menuApi.createItem(data);
        addItem(newItem);
        return newItem;
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditItem = (item) => {
    setEditItem(item);
    setShowAddModal(true);
  };

  const handleCloseModal = () => {
    setShowAddModal(false);
    setEditItem(null);
  };

  const handleToggle = async (itemId) => {
    try {
      await menuApi.toggleItemAvailability(itemId);
      toggleItemAvailability(itemId);
    } catch (error) {
      console.error('Failed to toggle availability:', error);
    }
  };

  const handleDeleteClick = (item) => {
    setDeleteModal({ open: true, itemId: item.id, itemName: item.name });
  };

  const handleDeleteConfirm = async () => {
    if (!deleteModal.itemId) return;
    try {
      await menuApi.deleteItem(deleteModal.itemId);
      deleteItem(deleteModal.itemId);
      setDeleteModal({ open: false, itemId: null, itemName: '' });
    } catch (error) {
      console.error('Failed to delete item:', error);
    }
  };

  // Category handlers
  const handleOpenCategoryModal = (category = null) => {
    setEditCategory(category);
    setCategoryName(category?.name || '');
    setShowCategoryModal(true);
  };

  const handleCloseCategoryModal = () => {
    setShowCategoryModal(false);
    setEditCategory(null);
    setCategoryName('');
  };

  const handleSubmitCategory = async (e) => {
    e.preventDefault();
    if (!categoryName.trim()) return;

    setCategorySubmitting(true);
    try {
      if (editCategory) {
        const updated = await menuApi.updateCategory(editCategory.id, { name: categoryName.trim() });
        updateCategory(editCategory.id, updated);
      } else {
        const newCat = await menuApi.createCategory({ name: categoryName.trim() });
        addCategory(newCat);
      }
      handleCloseCategoryModal();
    } catch (error) {
      console.error('Failed to save category:', error);
    } finally {
      setCategorySubmitting(false);
    }
  };

  const handleDeleteCategoryClick = (category) => {
    const itemsInCategory = items.filter((item) => item.categoryId === category.id);
    setDeleteCategoryModal({
      open: true,
      categoryId: category.id,
      categoryName: category.name,
      itemsCount: itemsInCategory.length
    });
  };

  const handleDeleteCategoryConfirm = async (deleteItems = false) => {
    if (!deleteCategoryModal.categoryId) return;
    try {
      // Si on doit supprimer les articles aussi
      if (deleteItems) {
        const itemsInCategory = items.filter((item) => item.categoryId === deleteCategoryModal.categoryId);
        // Supprimer tous les articles de la catégorie
        await Promise.all(itemsInCategory.map((item) => menuApi.deleteItem(item.id)));
        // Mettre à jour le store
        itemsInCategory.forEach((item) => deleteItem(item.id));
      }

      await menuApi.deleteCategory(deleteCategoryModal.categoryId);
      deleteCategoryFromStore(deleteCategoryModal.categoryId);
      setDeleteCategoryModal({ open: false, categoryId: null, categoryName: '', itemsCount: 0 });
    } catch (error) {
      console.error('Failed to delete category:', error);
    }
  };

  // Group items by category
  const itemsByCategory = categories.map((cat) => ({
    category: cat,
    items: items.filter((item) => item.categoryId === cat.id),
  })).filter((group) => group.items.length > 0);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  return (
    <div className="pb-24 lg:pb-0">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4 sm:mb-6">
        <div>
          <p className="text-muted-foreground text-sm">
            {items.length} article{items.length > 1 ? 's' : ''} • {categories.length} catégorie{categories.length > 1 ? 's' : ''}
          </p>
        </div>
        <div className="flex gap-1.5 sm:gap-2">
          {/* TV Display Button */}
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate('/menu-tv')}
            className="relative overflow-hidden group bg-gradient-to-r from-slate-900 to-slate-800 border-slate-700 hover:border-orange-500/50 text-white hover:text-white sm:size-default"
            disabled={items.length === 0}
          >
            <div className="absolute inset-0 bg-gradient-to-r from-orange-500/20 to-amber-500/20 opacity-0 group-hover:opacity-100 transition-opacity" />
            <Tv className="w-4 h-4 sm:mr-2 text-orange-400" />
            <span className="relative hidden sm:inline">Affichage TV</span>
            <ExternalLink className="w-3 h-3 ml-1.5 opacity-50 hidden sm:inline" />
          </Button>
          <Button variant="outline" size="sm" onClick={() => handleOpenCategoryModal()} className="sm:size-default">
            <FolderPlus className="w-4 h-4 sm:mr-2" />
            <span className="hidden sm:inline">Catégorie</span>
          </Button>
          <Button size="sm" onClick={() => setShowAddModal(true)} disabled={categories.length === 0} className="sm:size-default">
            <Plus className="w-4 h-4 sm:mr-2" />
            <span className="hidden sm:inline">Article</span>
          </Button>
        </div>
      </div>

      {/* Warning if no categories */}
      {categories.length === 0 && (
        <div className="mb-6 p-4 rounded-lg bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800">
          <p className="text-sm text-amber-800 dark:text-amber-200">
            <strong>Aucune catégorie.</strong> Créez d'abord une catégorie (ex: Pizzas, Burgers, Boissons) pour pouvoir ajouter des articles.
          </p>
        </div>
      )}

      {/* Menu items by category */}
      {itemsByCategory.length === 0 ? (
        <EmptyState
          icon={UtensilsCrossed}
          title="Aucun article"
          description="Ajoutez des articles à votre menu pour commencer à recevoir des commandes."
          action="Ajouter un article"
          onAction={() => setShowAddModal(true)}
        />
      ) : (
        <div className="space-y-8">
          {itemsByCategory.map(({ category, items: categoryItems }) => (
            <div key={category.id}>
              <div className="flex items-center gap-2 mb-3 sm:mb-4 group">
                <h2 className="text-lg sm:text-xl font-semibold">{capitalize(category.name)}</h2>
                <span className="text-xs sm:text-sm text-muted-foreground">({categoryItems.length})</span>
                <div className="flex gap-1 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity ml-auto sm:ml-0">
                  <button
                    onClick={() => handleOpenCategoryModal(category)}
                    className="p-1.5 hover:bg-muted rounded-lg touch-target"
                    title="Modifier"
                  >
                    <Pencil className="w-4 h-4 text-muted-foreground" />
                  </button>
                  <button
                    onClick={() => handleDeleteCategoryClick(category)}
                    className="p-1.5 hover:bg-muted rounded-lg touch-target"
                    title="Supprimer"
                  >
                    <Trash2 className="w-4 h-4 text-muted-foreground" />
                  </button>
                </div>
              </div>
              <div className="grid gap-3 sm:gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
                {categoryItems.map((item) => (
                  <MenuItemCard
                    key={item.id}
                    item={item}
                    onEdit={handleEditItem}
                    onToggle={handleToggle}
                    onDelete={handleDeleteClick}
                  />
                ))}
              </div>
            </div>
          ))}

          {/* Empty categories */}
          {categories.filter((cat) => !items.some((item) => item.categoryId === cat.id)).length > 0 && (
            <div className="pt-4 border-t border-border">
              <h3 className="text-sm font-medium text-muted-foreground mb-3">Catégories vides</h3>
              <div className="flex flex-wrap gap-2">
                {categories.filter((cat) => !items.some((item) => item.categoryId === cat.id)).map((category) => (
                  <div
                    key={category.id}
                    className="flex items-center gap-2 px-3 py-1.5 bg-muted rounded-full text-sm"
                  >
                    <span>{capitalize(category.name)}</span>
                    <button
                      onClick={() => handleOpenCategoryModal(category)}
                      className="p-0.5 hover:bg-background rounded"
                    >
                      <Pencil className="w-3 h-3" />
                    </button>
                    <button
                      onClick={() => handleDeleteCategoryClick(category)}
                      className="p-0.5 hover:bg-background rounded text-destructive"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Add/Edit item modal */}
      <AddItemModal
        open={showAddModal}
        onClose={handleCloseModal}
        categories={categories}
        onSubmit={handleSubmitItem}
        loading={submitting}
        editItem={editItem}
      />

      {/* Delete confirmation modal */}
      <ConfirmModal
        open={deleteModal.open}
        onClose={() => setDeleteModal({ open: false, itemId: null, itemName: '' })}
        onConfirm={handleDeleteConfirm}
        title="Supprimer l'article"
        message={`Êtes-vous sûr de vouloir supprimer "${deleteModal.itemName}" ? Cette action est irréversible.`}
        confirmText="Supprimer"
        cancelText="Annuler"
        variant="danger"
      />

      {/* Category modal */}
      <Dialog open={showCategoryModal} onOpenChange={handleCloseCategoryModal}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              {editCategory ? 'Modifier la catégorie' : 'Nouvelle catégorie'}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmitCategory} className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1">Nom de la catégorie</label>
              <Input
                value={categoryName}
                onChange={(e) => setCategoryName(e.target.value)}
                placeholder="Ex: Pizzas, Burgers, Boissons..."
                autoFocus
                required
              />
            </div>
            <div className="flex gap-2 justify-end">
              <Button type="button" variant="outline" onClick={handleCloseCategoryModal}>
                Annuler
              </Button>
              <Button type="submit" disabled={categorySubmitting || !categoryName.trim()}>
                {categorySubmitting ? 'Enregistrement...' : (editCategory ? 'Modifier' : 'Créer')}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete category confirmation modal */}
      <Dialog
        open={deleteCategoryModal.open}
        onOpenChange={() => setDeleteCategoryModal({ open: false, categoryId: null, categoryName: '', itemsCount: 0 })}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Supprimer la catégorie</DialogTitle>
          </DialogHeader>

          <div className="py-4">
            <p className="text-sm text-muted-foreground mb-4">
              Voulez-vous supprimer la catégorie <strong>"{deleteCategoryModal.categoryName}"</strong> ?
            </p>

            {deleteCategoryModal.itemsCount > 0 && (
              <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 mb-4">
                <p className="text-sm text-amber-800 dark:text-amber-200">
                  ⚠️ Cette catégorie contient <strong>{deleteCategoryModal.itemsCount} article{deleteCategoryModal.itemsCount > 1 ? 's' : ''}</strong>.
                </p>
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="flex flex-col gap-2">
            {deleteCategoryModal.itemsCount > 0 ? (
              <>
                <Button
                  variant="destructive"
                  onClick={() => handleDeleteCategoryConfirm(true)}
                  className="w-full"
                >
                  Supprimer la catégorie et ses {deleteCategoryModal.itemsCount} article{deleteCategoryModal.itemsCount > 1 ? 's' : ''}
                </Button>
                <Button
                  variant="ghost"
                  onClick={() => setDeleteCategoryModal({ open: false, categoryId: null, categoryName: '', itemsCount: 0 })}
                  className="w-full"
                >
                  Annuler
                </Button>
              </>
            ) : (
              <>
                <Button
                  variant="destructive"
                  onClick={() => handleDeleteCategoryConfirm(false)}
                  className="w-full"
                >
                  Supprimer
                </Button>
                <Button
                  variant="outline"
                  onClick={() => setDeleteCategoryModal({ open: false, categoryId: null, categoryName: '', itemsCount: 0 })}
                  className="w-full"
                >
                  Annuler
                </Button>
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default MenuPage;
