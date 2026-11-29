import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { FileService } from './file.service';
import { MAX_SIZE_BYTES, fileError } from './upload-rules';

describe('Règles d’envoi', () => {
  it('accepte un fichier ordinaire', () => {
    expect(fileError('rapport.pdf', 1000)).toBeNull();
    expect(fileError('sans-extension', MAX_SIZE_BYTES)).toBeNull();
  });

  it('refuse les exécutables, même avec une majuscule ou un point final', () => {
    for (const nom of ['virus.exe', 'VIRUS.EXE', 'virus.exe.', 'script.sh . ']) {
      expect(fileError(nom, 10)).toContain('pas autorisé');
    }
  });

  it('refuse un fichier de plus de 1 Go', () => {
    expect(fileError('gros.zip', MAX_SIZE_BYTES + 1)).toContain('1 Go');
  });
});

describe('FileService', () => {
  let service: FileService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(FileService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('envoie le fichier et sa durée', () => {
    service.upload(new File(['a'], 'a.txt'), 3).subscribe();

    const appel = http.expectOne('/api/files');
    expect(appel.request.method).toBe('POST');
    const corps = appel.request.body as FormData;
    expect(corps.get('expirationDays')).toBe('3');
    expect((corps.get('file') as File).name).toBe('a.txt');
    appel.flush({});
  });

  it('appelle les routes de liste, suppression et partage', () => {
    service.list().subscribe();
    service.delete(7).subscribe();
    service.shareInfo('abc').subscribe();

    http.expectOne('/api/files').flush([]);
    expect(http.expectOne('/api/files/7').request.method).toBe('DELETE');
    http.expectOne('/api/share/abc').flush({});
  });

  it('construit les adresses de partage et de téléchargement', () => {
    expect(service.downloadUrl('abc')).toBe('/api/share/abc/download');
    expect(service.shareLink('abc')).toBe(`${window.location.origin}/share/abc`);
  });
});
