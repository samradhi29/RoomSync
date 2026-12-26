import type { RoommateProfile } from "../types";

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

export const computeCompatibility = (
    mine: RoommateProfile | null | undefined,
    other: RoommateProfile
): { score: number; matches: string[]; differences: string[] } => {
    if (!mine) {
        return {
            score: 82,
            matches: [other.cleanliness, other.sleepSchedule, other.foodHabits].map((s) =>
                s.replace("-", " ")
            ),
            differences: []
        };
    }

    let score = 40;
    const matches: string[] = [];
    const differences: string[] = [];

    if (mine.city.toLowerCase() === other.city.toLowerCase()) {
        score += 10;
        matches.push("Same city");
    }
    if (mine.foodHabits === other.foodHabits) {
        score += 12;
        matches.push(`Both ${other.foodHabits}`);
    } else {
        differences.push(`Food: ${other.foodHabits}`);
    }
    if (mine.smoking === other.smoking) {
        score += 10;
        matches.push(`Smoking: ${other.smoking}`);
    } else {
        differences.push(`Smoking: ${other.smoking}`);
    }
    if (mine.drinking === other.drinking) {
        score += 8;
        matches.push(`Drinking: ${other.drinking}`);
    }
    if (mine.sleepSchedule === other.sleepSchedule || other.sleepSchedule === "flexible" || mine.sleepSchedule === "flexible") {
        score += 10;
        matches.push("Compatible sleep schedule");
    } else {
        differences.push(`Sleep: ${other.sleepSchedule}`);
    }
    if (mine.cleanliness === other.cleanliness) {
        score += 10;
        matches.push(`Cleanliness: ${other.cleanliness}`);
    } else {
        differences.push(`Cleanliness: ${other.cleanliness}`);
    }
    const budgetOverlap =
        Math.max(mine.rentBudgetMin, other.rentBudgetMin) <=
        Math.min(mine.rentBudgetMax, other.rentBudgetMax);
    if (budgetOverlap) {
        score += 8;
        matches.push("Budget aligned");
    }

    return {
        score: Math.min(99, score),
        matches: matches.slice(0, 4),
        differences: differences.slice(0, 3)
    };
};

export const labelize = (str: string): string =>
    str
        .split("-")
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(" ");
