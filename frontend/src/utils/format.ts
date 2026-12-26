export const formatINR = (amount: number): string => {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 0
    }).format(amount);
};

export const formatDate = (iso?: string): string => {
    if (!iso) return "—";
    return new Date(iso).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric"
    });
};

export const formatRelativeDue = (iso: string): { label: string; urgent: boolean; overdue: boolean } => {
    const diff = new Date(iso).getTime() - Date.now();
    const hours = Math.round(diff / (1000 * 60 * 60));
    if (hours < 0) return { label: `Overdue ${Math.abs(Math.round(hours / 24))}d`, urgent: true, overdue: true };
    if (hours < 24) return { label: `Due in ${Math.max(1, hours)}h`, urgent: true, overdue: false };
    const days = Math.round(hours / 24);
    return { label: `Due in ${days}d`, urgent: days <= 2, overdue: false };
};

export const getInitials = (name = "?"): string => {
    return name
        .split(" ")
        .filter(Boolean)
        .slice(0, 2)
        .map((n) => n[0]?.toUpperCase())
        .join("");
};

export const labelize = (str: string): string =>
    str
        .split("-")
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(" ");
