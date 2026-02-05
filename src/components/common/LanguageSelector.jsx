import { useState, useRef, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Globe, Check, ChevronDown, ChevronUp } from 'lucide-react';
import { languages, changeLanguage } from '../../i18n';
import { cn } from '../../utils/cn';
import useAuthStore from '../../stores/authStore';
import * as userApi from '../../api/user';

const LanguageSelector = ({ className, compact = false, saveToDb = true, dropdownPosition = 'auto' }) => {
  const { i18n, t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const dropdownRef = useRef(null);
  const buttonRef = useRef(null);
  const { isAuthenticated } = useAuthStore();

  // Trouver la langue actuelle - gérer les codes comme "fr-FR" ou "en-US"
  const currentLangCode = i18n.language?.split('-')[0] || 'fr';
  const currentLanguage = languages.find(lang => lang.code === currentLangCode) || languages[0];
  const isRTL = currentLanguage?.rtl || false;

  // Fermer le dropdown quand on clique ailleurs
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLanguageChange = async (langCode) => {
    if (langCode === currentLangCode) {
      setIsOpen(false);
      return;
    }

    setIsLoading(true);
    try {
      // Changer la langue localement
      changeLanguage(langCode);

      // Sauvegarder en DB si l'utilisateur est connecté
      if (saveToDb && isAuthenticated) {
        try {
          await userApi.updateLanguage(langCode);
        } catch (error) {
          // Ignorer l'erreur si non connecté
          console.log('Language saved locally only');
        }
      }
    } catch (error) {
      console.error('Erreur changement de langue:', error);
    } finally {
      setIsLoading(false);
      setIsOpen(false);
    }
  };

  // Déterminer la position du dropdown (haut ou bas selon l'espace disponible)
  const getDropdownPosition = () => {
    if (dropdownPosition === 'top') return 'bottom-full mb-2';
    if (dropdownPosition === 'bottom') return 'top-full mt-2';
    // Auto: par défaut vers le bas
    return 'top-full mt-2';
  };

  return (
    <div className={cn('relative', className)} ref={dropdownRef}>
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        disabled={isLoading}
        className={cn(
          'flex items-center gap-2 rounded-lg transition-all w-full',
          'hover:bg-muted/80 text-muted-foreground hover:text-foreground',
          compact ? 'p-2 justify-center' : 'px-3 py-2.5',
          isLoading && 'opacity-50 cursor-wait'
        )}
        dir={isRTL ? 'rtl' : 'ltr'}
      >
        <Globe className="w-4 h-4 shrink-0" />
        {!compact && (
          <>
            <span className="text-lg">{currentLanguage.flag}</span>
            <span className="text-sm font-medium flex-1 text-left">{currentLanguage.name}</span>
            {isOpen ? (
              <ChevronUp className="w-4 h-4 shrink-0" />
            ) : (
              <ChevronDown className="w-4 h-4 shrink-0" />
            )}
          </>
        )}
      </button>

      {isOpen && (
        <div
          className={cn(
            'absolute left-0 right-0 rounded-xl border border-border bg-popover shadow-xl z-[100] overflow-hidden',
            getDropdownPosition()
          )}
          style={{ minWidth: '200px' }}
          dir={isRTL ? 'rtl' : 'ltr'}
        >
          <div className="py-1">
            <div className="px-3 py-2 text-xs font-medium text-muted-foreground border-b border-border">
              {t('settings.selectLanguage')}
            </div>
            {languages.map((lang) => {
              const isSelected = lang.code === currentLangCode;
              return (
                <button
                  key={lang.code}
                  onClick={() => handleLanguageChange(lang.code)}
                  disabled={isLoading}
                  className={cn(
                    'w-full flex items-center gap-3 px-4 py-3 text-sm transition-colors',
                    isSelected
                      ? 'bg-primary/10 text-primary font-medium'
                      : 'hover:bg-muted text-foreground'
                  )}
                >
                  <span className="text-xl">{lang.flag}</span>
                  <span className="flex-1 text-left">{lang.name}</span>
                  {isSelected && <Check className="w-4 h-4 text-primary" />}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default LanguageSelector;
