import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';

import { errorMessage } from '../../core/api-errors';
import { formatDate, formatSize } from '../../core/format';
import { FileService, ShareInfo } from '../../core/files/file.service';

/** Page publique : affiche le fichier et propose de le télécharger, sans compte. */
@Component({
  selector: 'app-share',
  imports: [RouterLink],
  templateUrl: './share.html'
})
export class SharePage implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly fileService = inject(FileService);

  protected readonly info = signal<ShareInfo | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);

  protected readonly formatSize = formatSize;
  protected readonly formatDate = formatDate;

  private token = '';

  ngOnInit(): void {
    this.token = this.route.snapshot.paramMap.get('token') ?? '';

    this.fileService.shareInfo(this.token).subscribe({
      next: (info) => {
        this.info.set(info);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.error.set(errorMessage(err, { 404: 'Ce lien n’existe pas ou le fichier a été supprimé.' }));
      }
    });
  }

  protected downloadHref(): string {
    return this.fileService.downloadUrl(this.token);
  }
}
