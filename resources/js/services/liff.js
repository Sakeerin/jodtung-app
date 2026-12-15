import liff from '@line/liff';

const liffId = (import.meta.env.VITE_LINE_LIFF_ID || '').trim();

let initPromise = null;
let liffReady = false;

export const isLiffConfigured = () => Boolean(liffId);

export const initLiff = async () => {
    if (!isLiffConfigured()) {
        return false;
    }

    if (!initPromise) {
        initPromise = liff
            .init({ liffId })
            .then(() => {
                liffReady = true;
                return true;
            })
            .catch(() => {
                liffReady = false;
                return false;
            });
    }

    return initPromise;
};

export const isInLiffClient = () => {
    if (!liffReady) {
        return false;
    }

    try {
        return liff.isInClient();
    } catch {
        return false;
    }
};

export const isLiffLoggedIn = () => {
    if (!liffReady) {
        return false;
    }

    try {
        return liff.isLoggedIn();
    } catch {
        return false;
    }
};

export const getLiffIdToken = () => {
    if (!liffReady) {
        return null;
    }

    try {
        return liff.getIDToken() || null;
    } catch {
        return null;
    }
};

export const loginWithLiff = async (redirectUri) => {
    const initialized = await initLiff();
    if (!initialized) {
        return false;
    }

    liff.login(redirectUri ? { redirectUri } : undefined);
    return true;
};
