import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthResponse, LoginRequest } from '../models/domain.models';

const TOKEN_KEY = 'proplease_auth_token';
const USER_KEY = 'proplease_auth_user';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.apiUrl;

  /**
   * Set to true once the Spring Boot backend exposes a real authentication
   * endpoint (e.g., POST /api/auth/login).
   */
  readonly backendAuthEnabled = false;

  readonly currentUser = signal<Omit<AuthResponse, 'token'> | null>(this.loadStoredUser());

  login(credentials: LoginRequest): Observable<AuthResponse> {
    if (!this.backendAuthEnabled) {
      return throwError(
        () =>
          new Error(
            'Backend authentication is not implemented yet in the Spring Boot API. Add an authentication endpoint to enable sign-in.'
          )
      );
    }

    return this.http.post<AuthResponse>(`${this.baseUrl}/auth/login`, {
      email: credentials.email,
      password: credentials.password
    }).pipe(
      tap((response) => this.persistSession(response, credentials.rememberMe))
    );
  }

  logout(): void {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    sessionStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(USER_KEY);
    this.currentUser.set(null);
  }

  getToken(): string | null {
    return localStorage.getItem(TOKEN_KEY) ?? sessionStorage.getItem(TOKEN_KEY);
  }

  isAuthenticated(): boolean {
    return Boolean(this.getToken());
  }

  private persistSession(response: AuthResponse, rememberMe: boolean): void {
    const storage = rememberMe ? localStorage : sessionStorage;
    const user = {
      email: response.email,
      fullName: response.fullName,
      role: response.role
    };
    storage.setItem(TOKEN_KEY, response.token);
    storage.setItem(USER_KEY, JSON.stringify(user));
    this.currentUser.set(user);
  }

  private loadStoredUser(): Omit<AuthResponse, 'token'> | null {
    const raw = localStorage.getItem(USER_KEY) ?? sessionStorage.getItem(USER_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as Omit<AuthResponse, 'token'>;
    } catch {
      return null;
    }
  }
}
