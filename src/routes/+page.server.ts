import { listOrders } from '#lib/server/db.ts';

export const load = () => ({ orders: listOrders() });
