import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Type } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';

import { FilesPage } from './files/files';
import { HomePage } from './home/home';
import { LoginPage } from './login/login';
import { RegisterPage } from './register/register';
import { SharePage } from './share/share';

const fichier = {
  id: 1,
  originalName: 'rapport.pdf',
  sizeBytes: 2048,
  contentType: 'application/pdf',
  createdAt: '2026-11-27T10:00:00+00:00',
  expiresAt: '2026-12-04T10:00:00+00:00',
  expired: false,
  shareToken: 'abc'
};

describe('Pages', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ token: 'abc' }) } } }
      ]
    });
    http = TestBed.inject(HttpTestingController);
  });

  function afficher<T>(page: Type<T>): { fixture: ComponentFixture<T>; element: HTMLElement } {
    const fixture = TestBed.createComponent(page);
    fixture.detectChanges();
    return { fixture, element: fixture.nativeElement as HTMLElement };
  }

  function saisir(element: HTMLElement, id: string, valeur: string): void {
    const champ = element.querySelector<HTMLInputElement>(`#${id}`)!;
    champ.value = valeur;
    champ.dispatchEvent(new Event('input'));
    champ.dispatchEvent(new Event('blur'));
  }

  function valider(element: HTMLElement): void {
    element.querySelector('form')!.dispatchEvent(new Event('submit'));
  }

  for (const [page, route] of [[LoginPage, '/api/auth/login'], [RegisterPage, '/api/auth/register']] as const) {
    describe(route, () => {
      it('n’appelle pas l’API si le formulaire est invalide', () => {
        const { fixture, element } = afficher<unknown>(page);
        valider(element);
        fixture.detectChanges();

        http.expectNone(route);
        expect(element.querySelectorAll('.field-error').length).toBe(2);
      });

      it('ouvre la liste des fichiers après un succès', () => {
        const aller = spyOn(TestBed.inject(Router), 'navigate');
        const { element } = afficher<unknown>(page);
        saisir(element, 'email', 'alice@example.com');
        saisir(element, 'password', 'motdepasse123');
        valider(element);
        http.expectOne(route).flush({ token: 't', email: 'alice@example.com' });

        expect(aller).toHaveBeenCalledWith(['/files']);
      });

      it('affiche l’erreur renvoyée', () => {
        const { fixture, element } = afficher<unknown>(page);
        saisir(element, 'email', 'alice@example.com');
        saisir(element, 'password', 'motdepasse123');
        valider(element);
        const status = route.endsWith('login') ? 401 : 409;
        http.expectOne(route).flush({}, { status, statusText: 'x' });
        fixture.detectChanges();

        expect(element.querySelector('[role="alert"]')?.textContent).toContain(status === 401 ? 'incorrect' : 'existe déjà');
      });
    });
  }

  describe('Mes fichiers', () => {
    function ouvrir() {
      const page = afficher(FilesPage);
      http.expectOne('/api/files').flush([fichier]);
      page.fixture.detectChanges();
      return page;
    }
    const bouton = (element: HTMLElement, debut: string) =>
      element.querySelector<HTMLButtonElement>(`[aria-label^="${debut}"]`)!;

    it('liste les fichiers', () => {
      expect(ouvrir().element.textContent).toContain('rapport.pdf');
    });

    it('affiche l’état du lien et recharge avec les fichiers expirés', () => {
      const { fixture, element } = ouvrir();
      expect(element.textContent).toContain('Valide');

      element.querySelector<HTMLInputElement>('input.checkbox')!.click();
      http.expectOne('/api/files?expired=1').flush([{ ...fichier, expired: true }]);
      fixture.detectChanges();

      expect(element.querySelector('tbody')!.textContent).toContain('Expiré');
      expect(element.querySelector('[aria-label^="Copier"]')).toBeNull();
    });

    it('ne supprime rien sans confirmation', () => {
      const { element } = ouvrir();
      spyOn(window, 'confirm').and.returnValue(false);
      bouton(element, 'Supprimer').click();

      expect(window.confirm).toHaveBeenCalled();
      http.expectNone('/api/files/1');
    });

    it('supprime après confirmation puis recharge la liste', () => {
      const { fixture, element } = ouvrir();
      spyOn(window, 'confirm').and.returnValue(true);
      bouton(element, 'Supprimer').click();
      http.expectOne('/api/files/1').flush(null);
      http.expectOne('/api/files').flush([]);
      fixture.detectChanges();

      expect(element.textContent).toContain('a été supprimé');
      expect(element.textContent).toContain('Aucun fichier valide');
    });

    it('signale une suppression en échec', () => {
      const { fixture, element } = ouvrir();
      spyOn(window, 'confirm').and.returnValue(true);
      bouton(element, 'Supprimer').click();
      http.expectOne('/api/files/1').flush({}, { status: 404, statusText: 'x' });
      fixture.detectChanges();

      expect(element.querySelector('[role="alert"]')?.textContent).toContain('introuvable');
    });

    it('copie le lien de partage', async () => {
      const { fixture, element } = ouvrir();
      const copie = spyOn(navigator.clipboard, 'writeText').and.resolveTo();
      bouton(element, 'Copier').click();
      await fixture.whenStable();
      fixture.detectChanges();

      expect(copie).toHaveBeenCalledWith(`${window.location.origin}/share/abc`);
      expect(element.textContent).toContain('Lien copié');
    });

    it('signale une liste qui ne se charge pas', () => {
      const { fixture, element } = afficher(FilesPage);
      http.expectOne('/api/files').flush({}, { status: 500, statusText: 'x' });
      fixture.detectChanges();

      expect(element.querySelector('[role="alert"]')).not.toBeNull();
    });
  });

  describe('Page de partage', () => {
    it('affiche le fichier et le bouton de téléchargement', () => {
      const { fixture, element } = afficher(SharePage);
      http.expectOne('/api/share/abc').flush(fichier);
      fixture.detectChanges();

      expect(element.textContent).toContain('rapport.pdf');
      expect(element.textContent).toContain('application/pdf');
      expect(element.querySelector('a.button')?.getAttribute('href')).toBe('/api/share/abc/download');
    });

    it('explique qu’un lien a expiré', () => {
      const { fixture, element } = afficher(SharePage);
      http.expectOne('/api/share/abc').flush({}, { status: 410, statusText: 'x' });
      fixture.detectChanges();

      expect(element.querySelector('[role="alert"]')?.textContent).toContain('expiré');
    });
  });

  describe('Accueil', () => {
    it('invite un visiteur à se connecter', () => {
      expect(afficher(HomePage).element.textContent).toContain('Connecte-toi');
    });

    it('propose l’envoi à un utilisateur connecté', () => {
      localStorage.setItem('datashare.token', 't');

      expect(afficher(HomePage).element.querySelector('app-upload-card')).not.toBeNull();
    });
  });
});
