import { PieChart } from 'lucide-react';
import { formatPrice } from '../../utils/formatters';

const RevenueShareCard = ({ totalRevenue }) => {
  const walidShare = totalRevenue / 2;
  const abdelghaniShare = totalRevenue / 2;

  return (
    <div className="card-premium rounded-xl sm:rounded-2xl p-4 sm:p-6">
      <div className="flex items-center gap-2 sm:gap-3 mb-4 sm:mb-6">
        <div className="p-1.5 sm:p-2 bg-emerald-500/10 rounded-lg sm:rounded-xl shrink-0">
          <PieChart className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-400" />
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="font-semibold text-sm sm:text-base">Partage des revenus</h2>
          <p className="text-[10px] sm:text-xs text-muted-foreground">50/50 entre associés</p>
        </div>
      </div>

      <div className="space-y-3 sm:space-y-4">
        <div className="bg-gradient-to-r from-emerald-500/10 to-blue-500/10 rounded-lg sm:rounded-xl p-3 sm:p-4 border border-emerald-500/20">
          <p className="text-[10px] sm:text-xs text-muted-foreground mb-1">Revenu mensuel total</p>
          <p className="text-2xl sm:text-3xl font-bold gradient-text">{formatPrice(totalRevenue)}</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="bg-muted/30 rounded-lg sm:rounded-xl p-3 sm:p-4">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-7 h-7 sm:w-8 sm:h-8 bg-blue-500 rounded-full flex items-center justify-center text-white text-[10px] sm:text-xs font-bold shrink-0">
                WM
              </div>
              <span className="text-xs sm:text-sm font-medium truncate">Walid M.</span>
            </div>
            <p className="text-xl sm:text-2xl font-bold">{formatPrice(walidShare)}</p>
            <p className="text-[10px] sm:text-xs text-muted-foreground">50% des revenus</p>
          </div>

          <div className="bg-muted/30 rounded-lg sm:rounded-xl p-3 sm:p-4">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-7 h-7 sm:w-8 sm:h-8 bg-purple-500 rounded-full flex items-center justify-center text-white text-[10px] sm:text-xs font-bold shrink-0">
                AR
              </div>
              <span className="text-xs sm:text-sm font-medium truncate">Abdelghani R.</span>
            </div>
            <p className="text-xl sm:text-2xl font-bold">{formatPrice(abdelghaniShare)}</p>
            <p className="text-[10px] sm:text-xs text-muted-foreground">50% des revenus</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RevenueShareCard;
