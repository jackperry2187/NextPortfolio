const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// Parsed manually so a YYYY-MM-DD string isn't shifted a day by UTC-to-local conversion.
export const formatDate = (date: string) => {
    const [year, month, day] = date.split("-").map(Number);
    if (!year || !month || !day) return date;
    return `${MONTHS[month - 1]} ${day}, ${year}`;
};

export const Stat = (
    {
        label,
        value,
        size = "sm",
    }: Readonly<{
        label: string;
        value: number | string;
        size?: "sm" | "lg";
    }>
) => {
    return (
        <div className="flex flex-col items-center">
            <span className={size === "lg" ? "text-2xl text-sky-300" : "text-lg text-slate-100"}>
                {typeof value === "number" ? value.toLocaleString() : value}
            </span>
            <span className="text-xs uppercase tracking-wide text-slate-400">{label}</span>
        </div>
    );
}
