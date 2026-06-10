import { fmt } from "@/lib/domain/format";
import { monthlyInterest } from "@/lib/domain/interest";
import type { Debt } from "@/types/debt";

export default function PromoWarning({ debts }: { debts: Debt[] }) {
  // Find any card with a future promoEndsAt
  const now = new Date();
  const promoCards = debts.filter(
    (d) =>
      d.type === "card" &&
      d.promoEndsAt &&
      new Date(d.promoEndsAt) > now &&
      d.principal > 0
  );

  if (promoCards.length === 0) return null;

  return (
    <div className="flex flex-col gap-3 mb-6">
      {promoCards.map((card) => {
        const endDate = new Date(card.promoEndsAt!);
        const monthsRemaining = Math.max(
          1,
          Math.ceil((endDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24 * 30))
        );
        const postPromoApr = card.postPromoApr ?? 25;
        const postPromoMonthly = monthlyInterest(card.principal, postPromoApr);
        const recommendedMonthly = card.principal / monthsRemaining;

        return (
          <section
            key={card.id}
            className="flex gap-3 p-4 rounded border"
            style={{
              background: "linear-gradient(135deg, #2a1a0f 0%, #1a0f0a 100%)",
              borderColor: "#5a3a1f",
            }}
          >
            <div className="text-warm-300 text-2xl flex-shrink-0">⏱</div>
            <div>
              <div className="text-warm-300 font-semibold mb-1.5 text-sm">
                {card.name} 0% promo ends{" "}
                {endDate.toLocaleDateString("en-US", {
                  month: "long",
                  day: "numeric",
                  year: "numeric",
                })}{" "}
                (~{monthsRemaining} months)
              </div>
              <div className="text-warm-200 text-sm leading-relaxed">
                Balance: <strong className="text-warm-50">{fmt(card.principal)}</strong>.
                If unpaid, ~{postPromoApr}% APR kicks in — about{" "}
                <strong className="text-warm-50">{fmt(postPromoMonthly)}/mo</strong> in
                interest. To clear it in time, pay{" "}
                <strong className="text-warm-50">~{fmt(recommendedMonthly)}/mo</strong>.
              </div>
            </div>
          </section>
        );
      })}
    </div>
  );
}
