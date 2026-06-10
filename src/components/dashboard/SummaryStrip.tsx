import { fmt } from "@/lib/domain/format";

interface Props {
  totalOwed: number;
  cardsTotal: number;
  loansTotal: number;
  monthlyMin: number;
  principalPaid: number;
}

export default function SummaryStrip({
  totalOwed,
  cardsTotal,
  loansTotal,
  monthlyMin,
  principalPaid,
}: Props) {
  return (
    <section
      className="grid gap-6 p-6 md:p-7 rounded border border-warm-400/30 mb-6"
      style={{
        background: "linear-gradient(135deg, #161616 0%, #1a1612 100%)",
        gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
      }}
    >
      <Stat label="Total Owed" value={fmt(totalOwed)} accent="warm" large />
      <Stat label="Cards" value={fmt(cardsTotal)} accent="bad" />
      <Stat label="Loans" value={fmt(loansTotal)} />
      <Stat label="Monthly Min" value={fmt(monthlyMin)} />
      <Stat label="Principal Paid" value={fmt(principalPaid)} accent="good" />
    </section>
  );
}

function Stat({
  label,
  value,
  accent,
  large,
}: {
  label: string;
  value: string;
  accent?: "warm" | "good" | "bad";
  large?: boolean;
}) {
  const color =
    accent === "warm" ? "text-warm-300" :
    accent === "good" ? "text-good" :
    accent === "bad" ? "text-bad" : "text-warm-50";
  return (
    <div className="flex flex-col gap-1.5">
      <div className="eyebrow">{label}</div>
      <div
        className={`font-serif font-medium leading-tight ${color} ${
          large ? "text-3xl" : "text-2xl"
        }`}
      >
        {value}
      </div>
    </div>
  );
}
