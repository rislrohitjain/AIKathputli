import { HttpClient, HttpInterceptorFn } from "@angular/common/http";
import { Injectable, inject, signal } from "@angular/core";
import { CanActivateFn, Router } from "@angular/router";
import { Observable, tap } from "rxjs";
import { LoginResponse } from "../models/api.models";

const TOKEN_KEY = "aikatputli_admin_jwt";
const EMAIL_KEY = "aikatputli_admin_email";

@Injectable({ providedIn: "root" })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);

  readonly adminEmail = signal<string | null>(localStorage.getItem(EMAIL_KEY));

  getToken(): string | null {
    return localStorage.getItem(TOKEN_KEY);
  }

  isAuthenticated(): boolean {
    const token = this.getToken();
    if (!token) return false;
    try {
      const payload = JSON.parse(atob(token.split(".")[1]));
      if (typeof payload.exp === "number" && Date.now() >= payload.exp * 1000) {
        this.clearSession();
        return false;
      }
      return true;
    } catch {
      return false;
    }
  }

  login(email: string, password: string): Observable<LoginResponse> {
    return this.http.post<LoginResponse>("/api/auth/login", { email, password }).pipe(
      tap((res) => {
        localStorage.setItem(TOKEN_KEY, res.access_token);
        localStorage.setItem(EMAIL_KEY, res.email);
        this.adminEmail.set(res.email);
      })
    );
  }

  clearSession(): void {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(EMAIL_KEY);
    this.adminEmail.set(null);
  }

  logout(): void {
    this.clearSession();
    void this.router.navigate(["/admin/login"]);
  }
}

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token && req.url.startsWith("/api/admin")) {
    const cloned = req.clone({
      setHeaders: {
        Authorization: `Bearer ${token}`,
      },
    });
    return next(cloned);
  }
  return next(req);
};

export const authGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  if (auth.isAuthenticated()) {
    return true;
  }
  return router.createUrlTree(["/admin/login"]);
};
