interface NairaAmountProps {
  amount: number;
  className?: string;
}

export function NairaAmount({ amount, className = "" }: NairaAmountProps) {
  return (
    <span className={`inline-flex items-baseline tabular-nums ${className}`}>
      <span className="mr-0.5 font-sans text-[0.76em] font-semibold opacity-80">
        ₦
      </span>
      <span>{amount.toLocaleString("en-NG")}</span>
    </span>
  );
}
