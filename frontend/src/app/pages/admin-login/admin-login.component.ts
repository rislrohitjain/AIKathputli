import { CommonModule } from "@angular/common";
import { Component, inject, signal } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { Router, RouterLink } from "@angular/router";
import { AuthService } from "../../services/auth.service";

@Component({
  selector: "app-admin-login",
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <div class="relative min-h-screen flex items-center justify-center px-4 py-10 overflow-hidden">
      <!-- Blurred Pink City Twilight Backdrop -->
      <div
        class="absolute inset-0 pointer-events-none"
        style="
          background:
            radial-gradient(circle at 25% 25%, rgba(245, 158, 11, 0.2), transparent 45%),
            radial-gradient(circle at 75% 70%, rgba(190, 24, 93, 0.28), transparent 50%),
            linear-gradient(160deg, #1b070e 0%, #38121e 52%, #240c14 100%);
        "
      ></div>
      <div class="absolute inset-0 backdrop-blur-2xl bg-[#240C14]/35 pointer-events-none"></div>

      <!-- Centered Dark Glassmorphism Card with Jaipur Jharokha Corner Filigree -->
      <div class="relative z-10 w-full max-w-md jaipur-glass-elevated rounded-2xl p-7 sm:p-8 shadow-card">
        <!-- Corner Filigree Ornaments -->
        <svg viewBox="0 0 40 40" class="absolute top-2.5 left-2.5 w-7 h-7 text-[#D49A3A]/70 pointer-events-none" fill="none" stroke="currentColor" stroke-width="1.5">
          <path d="M2 24 V10 Q2 2 10 2 H24 M6 18 V12 Q6 6 12 6 H18" />
        </svg>
        <svg viewBox="0 0 40 40" class="absolute top-2.5 right-2.5 w-7 h-7 text-[#D49A3A]/70 pointer-events-none" fill="none" stroke="currentColor" stroke-width="1.5">
          <path d="M38 24 V10 Q38 2 30 2 H16 M34 18 V12 Q34 6 28 6 H22" />
        </svg>
        <svg viewBox="0 0 40 40" class="absolute bottom-2.5 left-2.5 w-7 h-7 text-[#D49A3A]/70 pointer-events-none" fill="none" stroke="currentColor" stroke-width="1.5">
          <path d="M2 16 V30 Q2 38 10 38 H24 M6 22 V28 Q6 34 12 34 H18" />
        </svg>
        <svg viewBox="0 0 40 40" class="absolute bottom-2.5 right-2.5 w-7 h-7 text-[#D49A3A]/70 pointer-events-none" fill="none" stroke="currentColor" stroke-width="1.5">
          <path d="M38 16 V30 Q38 38 30 38 H16 M34 22 V28 Q34 34 28 34 H22" />
        </svg>

        <div class="text-center mb-6">
          <span class="inline-block px-3 py-1 rounded-full bg-[#F59E0B]/15 border border-[#D49A3A]/45 text-[11px] uppercase tracking-widest text-[#F59E0B] font-semibold">
            Jaipur Heritage Edition
          </span>
          <h1 class="font-heritage text-3xl font-bold text-[#FFFDF9] mt-3">
            Hardik Control Room
          </h1>
          <p class="text-xs text-[#C8A4B4] mt-1">
            Director authentication for Ollama Engine, Prompts, Quizzes & Telemetry
          </p>
        </div>

        <form (ngSubmit)="submit()" class="space-y-4">
          <div>
            <label class="block text-xs font-medium text-[#FCE7F3] mb-1.5">Director Email</label>
            <input
              type="email"
              name="email"
              [(ngModel)]="email"
              required
              placeholder="director@aikathputli.in"
              class="w-full rounded-xl bg-[#240C14]/90 border border-[#D49A3A]/45 px-3.5 py-2.5 text-sm text-[#FFFDF9] placeholder-[#C8A4B4]/55 focus:outline-none focus:border-[#F59E0B]"
            />
          </div>

          <div>
            <label class="block text-xs font-medium text-[#FCE7F3] mb-1.5">Password</label>
            <div class="relative">
              <input
                [type]="showPassword() ? 'text' : 'password'"
                name="password"
                [(ngModel)]="password"
                required
                placeholder="Enter director password"
                class="w-full rounded-xl bg-[#240C14]/90 border border-[#D49A3A]/45 px-3.5 py-2.5 pr-16 text-sm text-[#FFFDF9] placeholder-[#C8A4B4]/55 focus:outline-none focus:border-[#F59E0B]"
              />
              <button
                type="button"
                (click)="showPassword.set(!showPassword())"
                class="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-[#F59E0B] hover:text-[#FFFDF9] px-1.5 py-0.5"
              >
                {{ showPassword() ? 'Hide' : 'Show' }}
              </button>
            </div>
          </div>

          @if (errorMsg()) {
            <div class="rounded-xl bg-rose-950/80 border border-rose-400/50 px-3.5 py-2.5 text-xs text-rose-100">
              {{ errorMsg() }}
            </div>
          }

          <button
            type="submit"
            [disabled]="loading()"
            class="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#F59E0B] to-[#D97706] text-[#240C14] font-semibold text-sm shadow-gold hover:brightness-110 disabled:opacity-50 transition"
          >
            {{ loading() ? 'Authenticating...' : 'Sign in to Hardik Control Room' }}
          </button>
        </form>

        <div class="mt-5 pt-4 border-t border-[#D49A3A]/25 flex items-center justify-between text-xs">
          <a routerLink="/" class="text-[#FCE7F3] hover:text-[#F59E0B] transition">
            ← Back to Guest Stage
          </a>
          <span class="tabular-metric text-[11px] text-[#C8A4B4]">JWT Protected</span>
        </div>
      </div>
    </div>
  `,
})
export class AdminLoginComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  email = "director@aikathputli.in";
  password = "";
  readonly showPassword = signal(false);
  readonly loading = signal(false);
  readonly errorMsg = signal<string | null>(null);

  submit(): void {
    this.errorMsg.set(null);
    this.loading.set(true);
    this.auth.login(this.email, this.password).subscribe({
      next: () => {
        this.loading.set(false);
        void this.router.navigate(["/admin/dashboard"]);
      },
      error: (err) => {
        this.loading.set(false);
        this.errorMsg.set(err?.error?.detail || "Authentication failed. Check credentials and backend.");
      },
    });
  }
}
