// Vite does not proxy /services or /metrics (see vite.config.js). In
// development, getFabricServer() in src/utils/head.ts returns
// http://localhost:9000 and the app calls this mock directly. Use SDS_PORT
// to override when 9000 is taken.
// This is a dedicated variable rather than PORT: `pnpm start` runs this
// service alongside Vite, which also reads PORT for its own dev-server port,
// so sharing the name would make a single PORT value collide between the two.
export const PORT = parseInt(process.env.SDS_PORT, 10) || 9000;
