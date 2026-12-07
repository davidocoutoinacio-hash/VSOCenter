import "next-auth";
import "next-auth/jwt";

declare module "next-auth" {
  interface Session {
    accessToken?: string;
    staffRole?: string;
    mustChangePassword?: boolean;
    user?: {
      id?: string;
      name?: string | null;
      email?: string | null;
      avatarUrl?: string | null;
    };
  }

  interface User {
    accessToken?: string;
    staffRole?: string;
    mustChangePassword?: boolean;
    avatarUrl?: string | null;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    accessToken?: string;
    staffRole?: string;
    mustChangePassword?: boolean;
    avatarUrl?: string | null;
    userId?: string;
  }
}
