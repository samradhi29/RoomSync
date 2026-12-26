export const escapeRegex = (value: string): string => {
    return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
};

export const getParamId = (param: string | string[] | undefined): string => {
    if (Array.isArray(param)) {
        return param[0] ?? "";
    }
    return param ?? "";
};

export class AppError extends Error {
    statusCode: number;

    constructor(message: string, statusCode: number) {
        super(message);
        this.statusCode = statusCode;
        this.name = "AppError";
    }
}
