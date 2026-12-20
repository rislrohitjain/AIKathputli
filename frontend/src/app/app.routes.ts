import { Routes } from "@angular/router";
import { AdminDashboardComponent } from "./pages/admin-dashboard/admin-dashboard.component";
import { AdminLoginComponent } from "./pages/admin-login/admin-login.component";
import { GuestStageComponent } from "./pages/guest-stage/guest-stage.component";
import { authGuard } from "./services/auth.service";

export const routes: Routes = [
  { path: "", component: GuestStageComponent },
  { path: "admin/login", component: AdminLoginComponent },
  {
    path: "admin/dashboard",
    component: AdminDashboardComponent,
    canActivate: [authGuard],
  },
  { path: "**", redirectTo: "" },
];
