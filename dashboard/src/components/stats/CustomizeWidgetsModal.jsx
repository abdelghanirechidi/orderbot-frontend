import { useState } from 'react';
import { Settings2, GripVertical, Eye, EyeOff, RotateCcw, X } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '../ui/dialog';
import { Button } from '../ui/button';
import { Switch } from '../ui/switch';
import useStatsWidgetStore from '../../stores/statsWidgetStore';
import { cn } from '../../utils/cn';

const DraggableItem = ({ id, label, enabled, onToggle, onDragStart, onDragOver, onDragEnter, onDragLeave, onDrop, isDragging, isDragOver }) => {
  return (
    <div
      draggable
      onDragStart={(e) => onDragStart(e, id)}
      onDragOver={onDragOver}
      onDragEnter={(e) => onDragEnter(e, id)}
      onDragLeave={onDragLeave}
      onDrop={(e) => onDrop(e, id)}
      className={cn(
        'flex items-center gap-3 p-3 rounded-xl bg-muted/30 border-2 cursor-grab active:cursor-grabbing transition-all duration-200',
        isDragging && 'opacity-50 scale-95 border-dashed border-primary/50',
        isDragOver && !isDragging && 'border-primary bg-primary/10 scale-[1.02]',
        !isDragOver && !isDragging && 'border-transparent hover:border-border/50',
        !enabled && 'opacity-60'
      )}
    >
      <GripVertical className="w-4 h-4 text-muted-foreground flex-shrink-0" />
      <span className="flex-1 text-sm font-medium">{label}</span>
      <Switch
        checked={enabled}
        onCheckedChange={onToggle}
        className="flex-shrink-0"
      />
    </div>
  );
};

const CustomizeWidgetsModal = ({ open, onClose }) => {
  const {
    widgets,
    statsCards,
    toggleWidget,
    toggleStatsCard,
    reorderWidgets,
    reorderStatsCards,
    getSortedWidgets,
    getSortedStatsCards,
    resetToDefaults,
  } = useStatsWidgetStore();

  const [draggedItem, setDraggedItem] = useState(null);
  const [dragOverItem, setDragOverItem] = useState(null);
  const [activeSection, setActiveSection] = useState('widgets');

  const sortedWidgets = getSortedWidgets();
  const sortedStatsCards = getSortedStatsCards();

  const handleDragStart = (e, id, type) => {
    setDraggedItem({ id, type });
    e.dataTransfer.effectAllowed = 'move';
    // Add a small delay for visual feedback
    setTimeout(() => {
      e.target.style.opacity = '0.5';
    }, 0);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const handleDragEnter = (e, targetId, type) => {
    e.preventDefault();
    if (draggedItem && draggedItem.type === type && draggedItem.id !== targetId) {
      setDragOverItem({ id: targetId, type });
    }
  };

  const handleDragLeave = (e) => {
    // Only clear if leaving the element entirely
    if (!e.currentTarget.contains(e.relatedTarget)) {
      setDragOverItem(null);
    }
  };

  const handleDragEnd = () => {
    setDraggedItem(null);
    setDragOverItem(null);
  };

  const handleDrop = (e, targetId, type) => {
    e.preventDefault();
    if (!draggedItem || draggedItem.type !== type) {
      setDragOverItem(null);
      return;
    }

    const items = type === 'widgets' ? sortedWidgets : sortedStatsCards;
    const draggedIndex = items.findIndex((item) => item.id === draggedItem.id);
    const targetIndex = items.findIndex((item) => item.id === targetId);

    if (draggedIndex !== targetIndex) {
      const newOrder = items.map((item) => item.id);
      const [removed] = newOrder.splice(draggedIndex, 1);
      newOrder.splice(targetIndex, 0, removed);

      if (type === 'widgets') {
        reorderWidgets(newOrder);
      } else {
        reorderStatsCards(newOrder);
      }
    }

    setDraggedItem(null);
    setDragOverItem(null);
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md max-h-[85vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Settings2 className="w-5 h-5 text-primary" />
            Personnaliser les widgets
          </DialogTitle>
        </DialogHeader>

        {/* Section tabs */}
        <div className="flex gap-2 p-1 bg-muted/30 rounded-xl">
          <button
            onClick={() => setActiveSection('widgets')}
            className={cn(
              'flex-1 px-4 py-2 text-sm font-medium rounded-lg transition-all',
              activeSection === 'widgets'
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            )}
          >
            Widgets
          </button>
          <button
            onClick={() => setActiveSection('cards')}
            className={cn(
              'flex-1 px-4 py-2 text-sm font-medium rounded-lg transition-all',
              activeSection === 'cards'
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            )}
          >
            Cartes stats
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto py-2">
          <p className="text-xs text-muted-foreground mb-3">
            Glissez pour réorganiser, utilisez le toggle pour afficher/masquer
          </p>

          <div className="space-y-2" onDragEnd={handleDragEnd}>
            {activeSection === 'widgets' ? (
              sortedWidgets.map((widget) => (
                <DraggableItem
                  key={widget.id}
                  id={widget.id}
                  label={widget.label}
                  enabled={widget.enabled}
                  onToggle={() => toggleWidget(widget.id)}
                  onDragStart={(e) => handleDragStart(e, widget.id, 'widgets')}
                  onDragOver={handleDragOver}
                  onDragEnter={(e) => handleDragEnter(e, widget.id, 'widgets')}
                  onDragLeave={handleDragLeave}
                  onDrop={(e) => handleDrop(e, widget.id, 'widgets')}
                  isDragging={draggedItem?.id === widget.id}
                  isDragOver={dragOverItem?.id === widget.id && dragOverItem?.type === 'widgets'}
                />
              ))
            ) : (
              sortedStatsCards.map((card) => (
                <DraggableItem
                  key={card.id}
                  id={card.id}
                  label={card.label}
                  enabled={card.enabled}
                  onToggle={() => toggleStatsCard(card.id)}
                  onDragStart={(e) => handleDragStart(e, card.id, 'cards')}
                  onDragOver={handleDragOver}
                  onDragEnter={(e) => handleDragEnter(e, card.id, 'cards')}
                  onDragLeave={handleDragLeave}
                  onDrop={(e) => handleDrop(e, card.id, 'cards')}
                  isDragging={draggedItem?.id === card.id}
                  isDragOver={dragOverItem?.id === card.id && dragOverItem?.type === 'cards'}
                />
              ))
            )}
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-2 pt-4 border-t border-border">
          <Button
            variant="outline"
            onClick={resetToDefaults}
            className="flex items-center gap-2"
          >
            <RotateCcw className="w-4 h-4" />
            Réinitialiser
          </Button>
          <Button onClick={onClose} className="flex-1">
            Terminé
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default CustomizeWidgetsModal;
