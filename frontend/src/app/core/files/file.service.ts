import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

/** Un fichier de l'historique, tel que renvoyé par GET /api/files. */
export interface FileItem {
  id: number;
  originalName: string;
  sizeBytes: number;
  contentType: string | null;
  createdAt: string;
  expiresAt: string;
  expired: boolean;
  shareToken: string;
}

/** Informations publiques d'un lien, tel que renvoyé par GET /api/share/{token}. */
export interface ShareInfo {
  originalName: string;
  sizeBytes: number;
  contentType: string | null;
  expiresAt: string;
}

@Injectable({ providedIn: 'root' })
export class FileService {
  private readonly http = inject(HttpClient);

  list(includeExpired = false): Observable<FileItem[]> {
    return this.http.get<FileItem[]>(includeExpired ? '/api/files?expired=1' : '/api/files');
  }

  upload(file: File, expirationDays: number): Observable<FileItem> {
    // FormData envoie le fichier en "multipart/form-data", le format attendu par le back
    const form = new FormData();
    form.append('file', file);
    form.append('expirationDays', String(expirationDays));
    return this.http.post<FileItem>('/api/files', form);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`/api/files/${id}`);
  }

  shareInfo(token: string): Observable<ShareInfo> {
    return this.http.get<ShareInfo>(`/api/share/${token}`);
  }

  /** Adresse que le navigateur utilise pour télécharger le fichier. */
  downloadUrl(token: string): string {
    return `/api/share/${token}/download`;
  }

  /** Lien à partager : pointe vers la page publique de l'application. */
  shareLink(token: string): string {
    return `${window.location.origin}/share/${token}`;
  }
}
