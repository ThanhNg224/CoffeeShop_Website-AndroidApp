export const MAX_QUANTITY = 999;

export type Id = number | string;
export type User = Readonly<{ id: Id; username: string }>;
export type Credentials = Readonly<{ email: string; password: string }>;
export type Product = Readonly<{ id: Id; name: string; price: string; image: string | null; description: string }>;
export type Feedback = Readonly<{ name: string; email: string; phoneNumber: string; feedback: string }>;
export type ShopGateway = {
  signIn(input: Credentials, signal?: AbortSignal): Promise<User | null>;
  menu(signal?: AbortSignal): Promise<Product[]>;
  product(id: Id, signal?: AbortSignal): Promise<Product>;
  submitOrder(id: Id, user: User, quantity: number): Promise<void>;
  feedback(input: Feedback): Promise<boolean>;
};

export function isId(value: unknown): value is Id {
  return (typeof value === 'number' && Number.isSafeInteger(value) && value >= 0) ||
    (typeof value === 'string' && /^[0-9]+$/.test(value));
}
