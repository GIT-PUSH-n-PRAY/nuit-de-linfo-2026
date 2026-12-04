// How many Suspense boundaries the first view needs are still loading (see Ready's `critical`).
let critical = 0;

export const criticalPending = () => critical;
export const addPending = () => void critical++;
export const removePending = () => void critical--;
