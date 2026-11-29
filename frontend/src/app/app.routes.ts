import { Routes } from '@angular/router';

import { authGuard } from './core/auth/auth.guard';

export const routes: Routes = [
  {
    // Accueil : accroche et envoi (pour un utilisateur connecté)
    path: '',
    loadComponent: () => import('./pages/home/home').then((m) => m.HomePage)
  },
  {
    path: 'login',
    loadComponent: () => import('./pages/login/login').then((m) => m.LoginPage)
  },
  {
    path: 'register',
    loadComponent: () => import('./pages/register/register').then((m) => m.RegisterPage)
  },
  {
    // Réservée aux utilisateurs connectés
    path: 'files',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/files/files').then((m) => m.FilesPage)
  },
  {
    // Page publique : n'importe qui avec le lien peut télécharger
    path: 'share/:token',
    loadComponent: () => import('./pages/share/share').then((m) => m.SharePage)
  },
  { path: '**', redirectTo: '' }
];
