import { Component, OnInit, inject, signal } from '@angular/core';

import { errorMessage } from '../../core/api-errors';
import { formatDate, formatSize } from '../../core/format';
import { FileItem, FileService } from '../../core/files/file.service';
import { UploadCard } from '../../shared/upload-card/upload-card';

@Component({
  selector: 'app-files',
  imports: [UploadCard],
  templateUrl: './files.html'
})
export class FilesPage implements OnInit {
  private readonly fileService = inject(FileService);

  protected readonly files = signal<FileItem[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly message = signal<string | null>(null);
  protected readonly showExpired = signal(false);

  protected readonly formatSize = formatSize;
  protected readonly formatDate = formatDate;

  ngOnInit(): void {
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.fileService.list(this.showExpired()).subscribe({
      next: (items) => {
        this.files.set(items);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.error.set(errorMessage(err));
      }
    });
  }

  protected toggleExpired(event: Event): void {
    this.showExpired.set((event.target as HTMLInputElement).checked);
    this.load();
  }

  protected copyLink(file: FileItem): void {
    const link = this.fileService.shareLink(file.shareToken);
    if (!navigator.clipboard) {
      this.error.set('Copie impossible dans ce navigateur. Sélectionnez le lien et copiez-le.');
      return;
    }
    navigator.clipboard.writeText(link).then(
      () => this.message.set('Lien copié dans le presse-papiers.'),
      () => this.error.set('Copie impossible. Sélectionnez le lien et copiez-le.')
    );
  }

  /** Suppression demandée par l'US06 : confirmation avant d'effacer définitivement. */
  protected remove(file: FileItem): void {
    if (!confirm(`Supprimer définitivement « ${file.originalName} » ? Cette action est irréversible.`)) {
      return;
    }

    this.error.set(null);
    this.message.set(null);
    this.fileService.delete(file.id).subscribe({
      next: () => {
        this.message.set(`« ${file.originalName} » a été supprimé.`);
        this.load();
      },
      error: (err) => this.error.set(errorMessage(err))
    });
  }
}
