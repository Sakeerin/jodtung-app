const thbFormatter = new Intl.NumberFormat('th-TH', {
    style: 'currency',
    currency: 'THB',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
});

export const formatCurrency = (value) => {
    const numeric = Number(value ?? 0);
    return thbFormatter.format(!Number.isFinite(numeric) ? 0 : numeric);
};

export const formatSignedCurrency = (value, type) => {
    const numeric = Number(value);
    const absValue = Math.abs(!Number.isFinite(numeric) ? 0 : numeric);
    const prefix = type === 'income' ? '+' : '-';
    return `${prefix}${thbFormatter.format(absValue)}`;
};

export const useCurrency = () => {
    return {
        formatCurrency,
        formatSignedCurrency,
    };
};
