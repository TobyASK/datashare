import { Component, ElementRef, inject, output, signal, viewChild } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';

import { errorMessage } from '../../core/api-errors';
import { formatSize } from '../../core/format';
import { FileItem, FileService } from '../../core/files/file.service';

// Mêmes règles que le back-end : 1 Go maximum, pas d'exécutables
const MAX_SIZE_BYTES = 1024 * 1024 * 1024;
const FORBIDDEN_EXTENSIONS = ['exe', 'bat', 'cmd', 'com', 'scr', 'msi', 'ps1', 'sh', 'vbs', 'js', 'jar'];

/** Durées proposées dans la liste « Expiration » de la maquette. */
export const DURATIONS: { days: number; label: string; phrase: string }[] = [
  { days: 1, label: 'Une journée', phrase: 'une journée' },
  { days: 2, label: 'Deux jours', phrase: 'deux jours' },
  { days: 3, label: 'Trois jours', phrase: 'trois jours' },
  { days: 4, label: 'Quatre jours', phrase: 'quatre jours' },
  { days: 5, label: 'Cinq jours', phrase: 'cinq jours' },
  { days: 6, label: 'Six jours', phrase: 'six jours' },
  { days: 7, label: 'Une semaine', phrase: 'une semaine' }
];

interface SentFile {
  name: string;
  link: string;
  phrase: string;
}

/**
 * Carte « Ajouter un fichier » : choix du fichier, durée, envoi, puis lien à copier.
 * Utilisée sur l'accueil et sur la page Mes fichiers.
 */
@Component({
  selector: 'app-upload-card',
  imports: [ReactiveFormsModule],
  templateUrl: './upload-card.html'
})
export class UploadCard {
  private readonly fileService = inject(FileService);
  private readonly fb = inject(FormBuilder);

  /** Émis après un envoi réussi, pour que la page recharge l'historique. */
  readonly uploaded = output<FileItem>();

  protected readonly fileInput = viewChild.required<ElementRef<HTMLInputElement>>('fileInput');

  protected readonly durations = DURATIONS;
  // Par défaut 7 jours, comme le prévoit la spécification (la maquette affiche « Une journée »)
  protected readonly form = this.fb.nonNullable.group({ expirationDays: [7] });

  protected readonly selectedName = signal<string | null>(null);
  protected readonly selectedSize = signal<string>('');
  protected readonly uploading = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly sent = signal<SentFile | null>(null);

  private selectedFile: File | null = null;

  protected choose(): void {
    this.fileInput().nativeElement.click();
  }

  protected onFileChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0] ?? null;

    this.error.set(null);
    this.sent.set(null);
    this.selectedFile = null;
    this.selectedName.set(null);

    if (!file) {
      return;
    }

    const extension = file.name.split('.').pop()?.toLowerCase() ?? '';
    if (FORBIDDEN_EXTENSIONS.includes(extension)) {
      this.error.set('Ce type de fichier n’est pas autorisé (exécutable ou script).');
      input.value = '';
      return;
    }
    if (file.size > MAX_SIZE_BYTES) {
      this.error.set('La taille des fichiers est limitée à 1 Go.');
      input.value = '';
      return;
    }

    this.selectedFile = file;
    this.selectedName.set(file.name);
    this.selectedSize.set(formatSize(file.size));
  }

  protected upload(): void {
    if (!this.selectedFile) {
      this.error.set('Choisissez un fichier à envoyer.');
      return;
    }

    this.uploading.set(true);
    this.error.set(null);
    const { expirationDays } = this.form.getRawValue();
    const file = this.selectedFile;

    this.fileService.upload(file, expirationDays).subscribe({
      next: (created) => {
        this.uploading.set(false);
        this.sent.set({
          name: created.originalName,
          link: this.fileService.shareLink(created.shareToken),
          phrase: DURATIONS.find((d) => d.days === expirationDays)?.phrase ?? ''
        });
        this.selectedFile = null;
        this.selectedName.set(null);
        this.uploaded.emit(created);
      },
      error: (err) => {
        this.uploading.set(false);
        this.error.set(errorMessage(err, { 400: 'Fichier refusé : type interdit ou durée invalide.', 422: 'Fichier refusé : type interdit ou durée invalide.' }));
      }
    });
  }

  protected copyLink(link: string): void {
    // navigator.clipboard n'est disponible que dans un contexte sécurisé (localhost ou HTTPS)
    if (!navigator.clipboard) {
      this.error.set('Copie impossible dans ce navigateur. Sélectionnez le lien et copiez-le.');
      return;
    }
    navigator.clipboard.writeText(link).then(
      () => this.error.set(null),
      () => this.error.set('Copie impossible. Sélectionnez le lien et copiez-le.')
    );
  }

  protected sendAnother(): void {
    this.sent.set(null);
    this.error.set(null);
  }
}
