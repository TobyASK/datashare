import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { UploadCard } from './upload-card';

describe('Carte d’envoi', () => {
  let fixture: ComponentFixture<UploadCard>;
  let element: HTMLElement;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    fixture = TestBed.createComponent(UploadCard);
    element = fixture.nativeElement as HTMLElement;
    http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
  });

  afterEach(() => http.verify());

  function choisir(nom: string): void {
    const champ = element.querySelector<HTMLInputElement>('#file')!;
    const donnees = new DataTransfer();
    donnees.items.add(new File(['contenu'], nom));
    champ.files = donnees.files;
    champ.dispatchEvent(new Event('change'));
    fixture.detectChanges();
  }

  function envoyer(): void {
    element.querySelector('form')!.dispatchEvent(new Event('submit'));
  }

  const alerte = () => element.querySelector('[role="alert"]')?.textContent ?? '';

  it('refuse un exécutable avant tout envoi', () => {
    choisir('virus.exe');

    expect(alerte()).toContain('pas autorisé');
    expect(element.querySelector<HTMLButtonElement>('[type="submit"]')!.disabled).toBeTrue();
  });

  it('demande de choisir un fichier', () => {
    envoyer();
    fixture.detectChanges();

    expect(alerte()).toContain('Choisissez un fichier');
  });

  it('envoie le fichier puis affiche le lien', async () => {
    const copie = spyOn(navigator.clipboard, 'writeText').and.resolveTo();
    choisir('note.txt');
    envoyer();
    http.expectOne('/api/files').flush({ originalName: 'note.txt', shareToken: 'abc' });
    fixture.detectChanges();

    expect(element.textContent).toContain('une semaine');
    const lien = element.querySelector<HTMLInputElement>('#last-link')!.value;
    expect(lien).toBe(`${window.location.origin}/share/abc`);

    const boutons = Array.from(element.querySelectorAll('button'));
    boutons.find((b) => b.textContent?.includes('Copier'))!.click();
    await fixture.whenStable();
    expect(copie).toHaveBeenCalledWith(lien);

    boutons.find((b) => b.textContent?.includes('Envoyer un autre'))!.click();
    fixture.detectChanges();
    expect(element.querySelector('#file')).not.toBeNull();
  });

  it('affiche le refus de l’API', () => {
    choisir('note.txt');
    envoyer();
    http.expectOne('/api/files').flush({}, { status: 422, statusText: 'x' });
    fixture.detectChanges();

    expect(alerte()).toContain('Fichier refusé');
  });
});
