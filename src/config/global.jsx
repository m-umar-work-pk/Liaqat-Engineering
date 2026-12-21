export const APP_NAME = import.meta.env.VITE_APP_NAME || "Liaqat Engineering";

export const notify = (msg, type = "info", duration = 3) => {
    const allowedTypes = ['success', 'error', 'info', 'warning', 'loading'];
    const finalType = allowedTypes.includes(type) ? type : 'info';
    const msgApi = window.__message;
    if (msgApi && msgApi[finalType]) {
        msgApi[finalType](msg, duration);
    }
};

export const getRandomId = () =>
    Date.now().toString(36) + Math.random().toString(36).substring(2);

export const isValidEmail = (email) => {
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    return emailRegex.test(email);
};

export const formatDate = (timestamp) => {
    if (!timestamp) return "";
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    return date.toLocaleDateString("en-US", {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });
};

export const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-PK', {
        style: 'currency',
        currency: 'PKR',
    }).format(amount);
};