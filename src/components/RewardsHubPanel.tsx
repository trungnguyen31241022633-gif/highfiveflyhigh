import React, { useState } from 'react';
import { Award, CheckCircle2, Flame, Gift, Handshake, Ticket, Users } from 'lucide-react';
import type { DashboardPayload, RewardCatalogItem } from '../types';
import { CHALLENGE_SCOPE_LABELS, REWARD_CATEGORY_LABELS, UI_COPY, type Lang } from '../i18n';

interface RewardsHubPanelProps {
  lang: Lang;
  data: DashboardPayload;
  onDataUpdated: (payload: DashboardPayload) => void;
}

type RewardCategoryFilter = 'All' | RewardCatalogItem['category'];

const REWARD_TEXT_VI: Record<
  string,
  { title: string; discountValue: string; description: string }
> = {
  'rew-utility-elec': {
    title: 'Giảm 15% Hóa đơn Tiền điện',
    discountValue: 'Giảm $12.00 Hóa đơn tháng',
    description: 'Khấu trừ trực tiếp vào kỳ thanh toán tiền điện hộ gia đình tiếp theo.',
  },
  'rew-utility-water': {
    title: 'Hoàn 20% Hóa đơn Nước sạch',
    discountValue: 'Giảm $8.50 Hóa đơn nước',
    description: 'Ưu đãi hóa đơn nước định kỳ dành cho hộ phân loại chuẩn trong 14 ngày.',
  },
  'rew-market-coop': {
    title: 'Phiếu mua hàng Siêu thị Không rác thải',
    discountValue: 'Voucher mua sắm $10.00',
    description: 'Áp dụng tại quầy thanh toán cho nông sản sạch và thực phẩm tái nạp.',
  },
  'rew-market-convenience': {
    title: 'Thẻ ưu đãi Cửa hàng Tiện lợi Xanh',
    discountValue: 'Voucher tức thì $5.00',
    description: 'Dùng cho bình nước tái sử dụng, đồ ăn nhẹ hữu cơ và nhu yếu phẩm.',
  },
  'rew-eco-compost': {
    title: 'Giảm 40% Thùng ủ phân hữu cơ tại bếp',
    discountValue: 'Giảm 40% từ đối tác',
    description: 'Thùng ủ rác bếp có bộ lọc than hoạt tính làm từ sợi tre tái chế.',
  },
  'rew-local-cafe': {
    title: 'Thẻ Mang ly cá nhân quán Cà phê Xanh',
    discountValue: 'Tặng 2 lượt refill + Giảm 25%',
    description: 'Đồng hành cùng các quán cà phê địa phương không ly nhựa dùng một lần.',
  },
};

const CHALLENGE_TEXT_VI: Record<
  string,
  { title: string; period: string; targetDescription: string }
> = {
  'chal-21-habit': {
    title: 'Thử thách 21 ngày Phân loại không lẫn tạp chất',
    period: 'Chiến dịch tháng · 12/2026',
    targetDescription:
      'Hoàn thành 21 ngày liên tiếp phân loại rác được xác minh đạt chuẩn không lẫn rác sai nhóm.',
  },
  'chal-district-battle': {
    title: 'Cúp Tái chế Khu phố Thảo Điền vs. Phú Mỹ Hưng',
    period: 'Thi đua khu phố · 2 tuần',
    targetDescription: 'Cùng khu dân cư thu hồi 2.500 kg nhựa PET sạch và lon nhôm tái chế.',
  },
  'chal-ewaste-drive': {
    title: 'Ngày hội Thu gom Pin & Rác thải Điện tử an toàn',
    period: 'Cuối tuần xanh · 18–20/12',
    targetDescription:
      'Đặt ít nhất 1 lịch xe tải chuyên dụng thu gom Rác nguy hại & Điện tử trong tháng.',
  },
};

export const RewardsHubPanel: React.FC<RewardsHubPanelProps> = ({
  lang,
  data,
  onDataUpdated,
}) => {
  const t = UI_COPY[lang].rewards;
  const rewardCatLabels = REWARD_CATEGORY_LABELS[lang];
  const scopeLabels = CHALLENGE_SCOPE_LABELS[lang];
  const { household, rewardsCatalog, challenges } = data;
  const [filter, setFilter] = useState<RewardCategoryFilter>('All');
  const [redeemingId, setRedeemingId] = useState<string | null>(null);
  const [joiningId, setJoiningId] = useState<string | null>(null);
  const [feedbackBanner, setFeedbackBanner] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const visibleRewards = rewardsCatalog.filter((r) =>
    filter === 'All' ? true : r.category === filter
  );

  const habitProgressPct = Math.min(
    100,
    Math.round((household.habitStreakDays / household.habitTargetDays) * 100)
  );

  const handleRedeem = async (reward: RewardCatalogItem) => {
    setFeedbackBanner(null);
    setRedeemingId(reward.id);
    try {
      const res = await fetch('/api/rewards/redeem', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: household.code, rewardId: reward.id }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setFeedbackBanner({
          type: 'error',
          text: json.message || 'Could not redeem reward.',
        });
        return;
      }
      onDataUpdated(json.data as DashboardPayload);
      const displayTitle =
        lang === 'vi' && REWARD_TEXT_VI[reward.id]
          ? REWARD_TEXT_VI[reward.id].title
          : reward.title;
      setFeedbackBanner({
        type: 'success',
        text:
          lang === 'vi'
            ? `Đã đổi "${displayTitle}" thành công! Mã ưu đãi: ${json.voucherCode}`
            : `Redeemed "${reward.title}"! Voucher code: ${json.voucherCode}`,
      });
    } finally {
      setRedeemingId(null);
    }
  };

  const handleJoinChallenge = async (challengeId: string) => {
    setFeedbackBanner(null);
    setJoiningId(challengeId);
    try {
      const res = await fetch('/api/challenges/join', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: household.code, challengeId }),
      });
      const json = await res.json();
      if (res.ok && json.ok) {
        onDataUpdated(json.data as DashboardPayload);
        setFeedbackBanner({
          type: 'success',
          text:
            lang === 'vi'
              ? 'Tham gia thử thách thành công! Đã cộng +30 Điểm Xanh khích lệ.'
              : 'Joined community challenge! +30 Green Points participation bonus credited.',
        });
      }
    } finally {
      setJoiningId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-emerald-950/10 pb-5">
        <p className="text-xs font-semibold text-emerald-700 mb-1">{t.kicker}</p>
        <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">{t.title}</h2>
        <p className="text-sm text-slate-600 mt-1 max-w-2xl">{t.subtitle}</p>
      </div>

      {feedbackBanner && (
        <div
          role="status"
          className={`rounded-xl p-3.5 border text-xs font-semibold flex items-center gap-2 ${
            feedbackBanner.type === 'success'
              ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
              : 'bg-red-50 border-red-300 text-red-950'
          }`}
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{feedbackBanner.text}</span>
        </div>
      )}

      {/* 21-Day Habit Streak & Points Wallet */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 bg-white/95 rounded-2xl border border-slate-200 p-5 sm:p-6 flex flex-col justify-between space-y-4">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Flame className="w-4 h-4 text-emerald-600" />
                <span>{t.habitTitle}</span>
              </h3>
              <p className="text-xs text-slate-600 mt-1">{t.habitDesc}</p>
            </div>
            <div className="text-right shrink-0">
              <p className="text-2xl font-bold text-emerald-700 font-mono tabular-nums">
                {household.habitStreakDays}/{household.habitTargetDays}
              </p>
              <p className="text-[11px] text-slate-500">{t.daysCompleted}</p>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {Array.from({ length: household.habitTargetDays }, (_, i) => {
              const dayNum = i + 1;
              const completed = dayNum <= household.habitStreakDays;
              return (
                <div
                  key={dayNum}
                  className={`py-2 rounded-lg text-center font-mono text-xs font-semibold tabular-nums border ${
                    completed
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'bg-slate-50 text-slate-500 border-slate-200'
                  }`}
                >
                  {lang === 'vi' ? `N${dayNum}` : `D${dayNum}`}
                </div>
              );
            })}
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between text-xs text-slate-600">
              <span>{t.milestoneProgress}</span>
              <span className="font-mono font-semibold tabular-nums">{habitProgressPct}%</span>
            </div>
            <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
              <div
                style={{ width: `${habitProgressPct}%` }}
                className="h-full bg-emerald-600 rounded-full transition-all"
              />
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 bg-emerald-950 text-white rounded-2xl p-5 sm:p-6 flex flex-col justify-between">
          <div>
            <p className="text-xs font-semibold text-emerald-300">{t.balanceLabel}</p>
            <p className="text-4xl font-extrabold font-mono tabular-nums mt-2">
              {household.greenPoints}{' '}
              <span className="text-base font-semibold text-emerald-300">{t.ptsUnit}</span>
            </p>
            <p className="text-xs text-emerald-100/80 mt-2 leading-relaxed">
              {t.balanceDescPrefix} {household.habitStreakDays}
              {t.balanceDescSuffix}
            </p>
          </div>

          <div className="mt-5 pt-4 border-t border-white/15">
            <p className="text-xs font-semibold text-emerald-200 mb-2 flex items-center gap-1.5">
              <Ticket className="w-3.5 h-3.5" />
              <span>
                {t.myVouchers} ({household.redeemedVouchers.length})
              </span>
            </p>
            {household.redeemedVouchers.length === 0 ? (
              <p className="text-xs text-emerald-100/70">{t.noVouchers}</p>
            ) : (
              <div className="space-y-1.5 max-h-28 overflow-y-auto">
                {household.redeemedVouchers.map((v) => (
                  <div
                    key={v.id}
                    className="rounded-lg bg-white/10 px-3 py-2 flex items-center justify-between gap-2 text-xs"
                  >
                    <span className="truncate font-medium">
                      {lang === 'vi' && REWARD_TEXT_VI[v.rewardId]
                        ? REWARD_TEXT_VI[v.rewardId].title
                        : v.title}
                    </span>
                    <span className="font-mono font-bold text-emerald-300 shrink-0">
                      {v.voucherCode}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Rewards Catalog */}
      <div className="bg-white/95 rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Gift className="w-4 h-4 text-emerald-600" />
              <span>{t.redeemTitle}</span>
            </h3>
            <p className="text-xs text-slate-500">{t.redeemSub}</p>
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-xl border border-slate-200">
            {(['All', 'Utility Bill', 'Supermarket', 'Eco Products', 'Local Business'] as const).map(
              (cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setFilter(cat)}
                  className={`btn-neon-outline px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap ${
                    filter === cat
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'text-slate-700 border-transparent hover:bg-white'
                  }`}
                >
                  {rewardCatLabels[cat]}
                </button>
              )
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {visibleRewards.map((reward) => {
            const affordable = household.greenPoints >= reward.pointsCost;
            const viCopy = lang === 'vi' ? REWARD_TEXT_VI[reward.id] : undefined;
            return (
              <div
                key={reward.id}
                className="rounded-xl border border-slate-200 bg-white p-4 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="text-[11px] font-semibold text-emerald-700">
                    {rewardCatLabels[reward.category]} · {reward.partner}
                  </div>
                  <h4 className="text-sm font-bold text-slate-900 mt-1">
                    {viCopy?.title || reward.title}
                  </h4>
                  <p className="text-xs font-semibold text-emerald-800 mt-1">
                    {viCopy?.discountValue || reward.discountValue}
                  </p>
                  <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                    {viCopy?.description || reward.description}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                  <span className="font-mono text-sm font-bold text-slate-900 tabular-nums">
                    {reward.pointsCost} {t.ptsUnit}
                  </span>
                  <button
                    type="button"
                    disabled={!affordable || redeemingId === reward.id}
                    onClick={() => handleRedeem(reward)}
                    className="btn-neon px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer disabled:opacity-45 whitespace-nowrap"
                  >
                    {redeemingId === reward.id
                      ? t.redeeming
                      : affordable
                      ? t.redeemBtn
                      : t.needMore}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Community Challenges & Co-Marketing */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 bg-white/95 rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4">
          <div>
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Users className="w-4 h-4 text-emerald-600" />
              <span>{t.challengesTitle}</span>
            </h3>
            <p className="text-xs text-slate-500">{t.challengesSub}</p>
          </div>

          <div className="space-y-3">
            {challenges.map((chal) => {
              const viChal = lang === 'vi' ? CHALLENGE_TEXT_VI[chal.id] : undefined;
              return (
                <div
                  key={chal.id}
                  className="rounded-xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="text-[11px] font-semibold text-emerald-700">
                      {scopeLabels[chal.scope]} · {viChal?.period || chal.period}
                    </div>
                    <h4 className="text-sm font-bold text-slate-900">
                      {viChal?.title || chal.title}
                    </h4>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {viChal?.targetDescription || chal.targetDescription}
                    </p>
                    <div className="flex items-center gap-3 text-[11px] text-slate-500 pt-1 tabular-nums">
                      <span>
                        {chal.participantsCount} {t.householdsJoined}
                      </span>
                      <span>·</span>
                      <span className="font-semibold text-emerald-700">
                        +{chal.bonusPoints} {t.bonusPts}
                      </span>
                    </div>
                  </div>

                  <div className="shrink-0">
                    {chal.joined ? (
                      <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800 whitespace-nowrap">
                        <Award className="w-3.5 h-3.5" />
                        <span>
                          {t.joinedLabel} ({chal.progressPercent}%)
                        </span>
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={joiningId === chal.id}
                        onClick={() => handleJoinChallenge(chal.id)}
                        className="btn-neon px-4 py-2 rounded-lg bg-emerald-600 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                      >
                        {joiningId === chal.id ? t.joiningBtn : t.joinBtn}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5 bg-white/95 rounded-2xl border border-slate-200 overflow-hidden flex flex-col">
          <img
            src="/images/community_garden_recycling_1797087970245.jpg"
            alt="Eco community neighborhood recycling hub"
            referrerPolicy="no-referrer"
            className="w-full h-48 object-cover"
          />
          <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between space-y-4">
            <div>
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Handshake className="w-4 h-4 text-emerald-600" />
                <span>{t.partnerTitle}</span>
              </h3>
              <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">{t.partnerDesc}</p>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs pt-2 border-t border-slate-100">
              <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                <p className="font-bold text-slate-900">GreenMart Co-op</p>
                <p className="text-[11px] text-slate-500">
                  {lang === 'vi' ? 'Đối tác Siêu thị Xanh' : 'Refill & Produce Partner'}
                </p>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                <p className="font-bold text-slate-900">EVN &amp; Sawaco Grid</p>
                <p className="text-[11px] text-slate-500">
                  {lang === 'vi' ? 'Tài trợ giảm Điện Nước' : 'Utility Rebate Sponsor'}
                </p>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                <p className="font-bold text-slate-900">BambooCraft Living</p>
                <p className="text-[11px] text-slate-500">
                  {lang === 'vi' ? 'Đồ gia dụng sinh thái' : 'Eco Homeware Partner'}
                </p>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                <p className="font-bold text-slate-900">Canopy Roasters</p>
                <p className="text-[11px] text-slate-500">
                  {lang === 'vi' ? 'Quán cà phê Không rác' : 'Local Zero-Cup Café'}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
