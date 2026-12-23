declare module 'midtrans-client' {
  interface SnapOptions {
    isProduction: boolean;
    serverKey: string;
    clientKey?: string;
  }
  interface CoreOptions {
    isProduction: boolean;
    serverKey: string;
    clientKey?: string;
  }
  class Snap {
    constructor(options: SnapOptions);
    createTransaction(payload: Record<string, unknown>): Promise<{ token: string; redirect_url: string }>;
    transaction: { status(orderId: string): Promise<Record<string, unknown>> };
  }
  class Core {
    constructor(options: CoreOptions);
    transaction: { status(orderId: string): Promise<Record<string, unknown>> };
  }
  const midtransClient: { Snap: typeof Snap; Core: typeof Core };
  export = midtransClient;
}
