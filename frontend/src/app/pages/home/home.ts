import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

import { AuthService } from '../../core/auth/auth.service';
import { UploadCard } from '../../shared/upload-card/upload-card';

/** Accueil : accroche de la marque et envoi d'un fichier pour un utilisateur connecté. */
@Component({
  selector: 'app-home',
  imports: [RouterLink, UploadCard],
  templateUrl: './home.html'
})
export class HomePage {
  protected readonly auth = inject(AuthService);
}
