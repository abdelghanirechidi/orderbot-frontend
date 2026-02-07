import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Mail, X, Send, Check, Loader2, AlertTriangle } from 'lucide-react';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import * as userApi from '../../api/user';
import useAuthStore from '../../stores/authStore';
import { cn } from '../../utils/cn';

const EmailVerificationAlert = () => {
  const { t } = useTranslation();
  const { user, updateUser } = useAuthStore();

  // IMPORTANT: Persist dismiss state per session (not per page navigation)
  // Only show again after user logs out and back in
  const dismissKey = `email-alert-dismissed-${user?.id}`;
  const [isDismissed, setIsDismissed] = useState(() => {
    return sessionStorage.getItem(dismissKey) === 'true';
  });

  // Check server for current emailVerified status on mount
  // This handles the case where email was verified externally (e.g. admin marked in DB)
  useEffect(() => {
    if (!user || user.emailVerified) return;

    const checkVerification = async () => {
      try {
        const profile = await userApi.getProfile();
        if (profile?.user?.emailVerified && updateUser) {
          updateUser({ emailVerified: true });
        }
      } catch {
        // Silently ignore - non-critical check
      }
    };

    checkVerification();
  }, [user?.id]);

  const [isExpanded, setIsExpanded] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [codeSent, setCodeSent] = useState(false);
  const [code, setCode] = useState('');
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);

  // Handle dismiss - persist to session storage
  const handleDismiss = () => {
    sessionStorage.setItem(dismissKey, 'true');
    setIsDismissed(true);
  };

  // Ne pas afficher si l'email est déjà vérifié ou si l'alerte est fermée
  if (!user || user.emailVerified || isDismissed || success) {
    return null;
  }

  const handleSendCode = async () => {
    setIsSending(true);
    setError(null);
    try {
      const result = await userApi.sendVerificationEmail();
      setCodeSent(true);
      setIsExpanded(true);

      // En mode dev, afficher l'URL de preview si disponible
      if (result.previewUrl) {
        console.log('📧 Preview email:', result.previewUrl);
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Erreur lors de l\'envoi');
    } finally {
      setIsSending(false);
    }
  };

  const handleVerifyCode = async () => {
    if (code.length !== 6) {
      setError('Le code doit contenir 6 chiffres');
      return;
    }

    setIsVerifying(true);
    setError(null);
    try {
      await userApi.verifyEmail(code);
      setSuccess(true);
      // Mettre à jour le store
      if (updateUser) {
        updateUser({ emailVerified: true });
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Code incorrect');
    } finally {
      setIsVerifying(false);
    }
  };

  return (
    <div className={cn(
      "relative overflow-hidden rounded-xl sm:rounded-2xl mb-4 sm:mb-6",
      "bg-gradient-to-r from-amber-500/15 via-orange-500/10 to-red-500/10",
      "border-2 border-amber-500/30",
      "shadow-lg shadow-amber-500/10"
    )}>
      {/* Animated background pulse */}
      <div className="absolute inset-0 bg-gradient-to-r from-amber-500/5 to-transparent animate-pulse" />

      <div className="relative p-4 sm:p-5">
        <div className="flex items-start gap-3 sm:gap-4">
          {/* Icon with warning indicator */}
          <div className="relative shrink-0">
            <div className="w-11 h-11 sm:w-12 sm:h-12 bg-gradient-to-br from-amber-500 to-orange-500 rounded-xl sm:rounded-2xl flex items-center justify-center shadow-lg shadow-amber-500/30">
              <Mail className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
            </div>
            <div className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 rounded-full flex items-center justify-center border-2 border-background animate-bounce">
              <AlertTriangle className="w-3 h-3 text-white" />
            </div>
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <h4 className="font-bold text-base sm:text-lg text-foreground flex items-center gap-2">
                <span>Email non vérifié</span>
                <span className="text-[10px] sm:text-xs font-semibold px-2 py-0.5 bg-red-500/20 text-red-500 rounded-full uppercase">
                  Important
                </span>
              </h4>
              <button
                onClick={handleDismiss}
                className="text-muted-foreground hover:text-foreground p-1.5 hover:bg-black/5 rounded-lg transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-sm text-muted-foreground mt-1.5 leading-relaxed">
              Votre adresse email <span className="font-semibold text-foreground bg-amber-500/10 px-1.5 py-0.5 rounded">{user.email}</span> n'est pas encore vérifiée.
              Vérifiez-la pour profiter de toutes les fonctionnalités.
            </p>

            {!isExpanded ? (
              <Button
                onClick={handleSendCode}
                disabled={isSending}
                className={cn(
                  "mt-4 h-10 sm:h-11 px-5 sm:px-6 rounded-xl font-semibold",
                  "bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600",
                  "text-white shadow-lg shadow-amber-500/30 hover:shadow-xl hover:shadow-amber-500/40",
                  "transition-all duration-200 hover:scale-[1.02] active:scale-[0.98]"
                )}
              >
                {isSending ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Envoi en cours...
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4 mr-2" />
                    Vérifier mon email maintenant
                  </>
                )}
              </Button>
            ) : (
              <div className="mt-4 space-y-3">
                {codeSent && (
                  <div className="flex items-center gap-2 p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl">
                    <Check className="w-4 h-4 text-emerald-500 shrink-0" />
                    <p className="text-sm text-emerald-600 dark:text-emerald-400 font-medium">
                      Un code de vérification a été envoyé à votre adresse email.
                    </p>
                  </div>
                )}

                <div className="flex flex-col sm:flex-row gap-2 sm:gap-3">
                  <Input
                    type="text"
                    value={code}
                    onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="• • • • • •"
                    className="h-11 sm:h-12 w-full sm:w-44 text-center text-xl font-mono tracking-[0.5em] border-2 border-amber-500/30 focus:border-amber-500"
                    maxLength={6}
                  />
                  <Button
                    onClick={handleVerifyCode}
                    disabled={isVerifying || code.length !== 6}
                    className={cn(
                      "h-11 sm:h-12 px-6 rounded-xl font-semibold",
                      "bg-gradient-to-r from-emerald-500 to-green-500 hover:from-emerald-600 hover:to-green-600",
                      "disabled:from-gray-400 disabled:to-gray-500"
                    )}
                  >
                    {isVerifying ? (
                      <Loader2 className="w-5 h-5 animate-spin" />
                    ) : (
                      <>
                        <Check className="w-5 h-5 mr-2" />
                        Valider
                      </>
                    )}
                  </Button>
                </div>

                {error && (
                  <div className="flex items-center gap-2 p-3 bg-red-500/10 border border-red-500/20 rounded-xl">
                    <AlertTriangle className="w-4 h-4 text-red-500 shrink-0" />
                    <p className="text-sm text-red-500 font-medium">{error}</p>
                  </div>
                )}

                <button
                  onClick={handleSendCode}
                  disabled={isSending}
                  className="text-sm text-amber-600 dark:text-amber-400 hover:text-amber-700 dark:hover:text-amber-300 font-medium underline underline-offset-2"
                >
                  {isSending ? 'Envoi en cours...' : 'Renvoyer le code'}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default EmailVerificationAlert;
