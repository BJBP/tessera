export type Role = "admin" | "user";

export interface User {
  email: string;
  role: Role;
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
  role: Role;
  email: string;
}
