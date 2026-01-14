import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Mail, X, Send, Check, Loader2 } from 'lucide-react';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import * as userApi from '../../api/user';
import useAuthStore from '../../stores/authStore';

const EmailVerificationAlert = () => {
  const { t } = useTranslation();
  const { user, updateUser } = useAuthStore();
  const [isDismissed, setIsDismissed] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [codeSent, setCodeSent] = useState(false);
  const [code, setCode] = useState('');
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);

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
    <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl p-4 mb-4">
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 bg-amber-500/20 rounded-lg flex items-center justify-center shrink-0">
          <Mail className="w-5 h-5 text-amber-500" />
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <h4 className="font-semibold text-foreground">
              Email non vérifié
            </h4>
            <button
              onClick={() => setIsDismissed(true)}
              className="text-muted-foreground hover:text-foreground p-1"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <p className="text-sm text-muted-foreground mt-1">
            Votre adresse email <span className="font-medium text-foreground">{user.email}</span> n'est pas encore vérifiée.
          </p>

          {!isExpanded ? (
            <Button
              variant="outline"
              size="sm"
              onClick={handleSendCode}
              disabled={isSending}
              className="mt-3 border-amber-500/30 text-amber-600 hover:bg-amber-500/10"
            >
              {isSending ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Envoi...
                </>
              ) : (
                <>
                  <Send className="w-4 h-4 mr-2" />
                  Vérifier mon email
                </>
              )}
            </Button>
          ) : (
            <div className="mt-3 space-y-3">
              {codeSent && (
                <p className="text-sm text-emerald-600">
                  Un code a été envoyé à votre adresse email.
                </p>
              )}

              <div className="flex gap-2">
                <Input
                  type="text"
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="Code à 6 chiffres"
                  className="w-40 text-center text-lg tracking-widest"
                  maxLength={6}
                />
                <Button
                  onClick={handleVerifyCode}
                  disabled={isVerifying || code.length !== 6}
                  size="sm"
                >
                  {isVerifying ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Check className="w-4 h-4" />
                  )}
                </Button>
              </div>

              {error && (
                <p className="text-sm text-red-500">{error}</p>
              )}

              <button
                onClick={handleSendCode}
                disabled={isSending}
                className="text-xs text-muted-foreground hover:text-foreground underline"
              >
                Renvoyer le code
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default EmailVerificationAlert;
