// Trois parcours critiques du prototype, joués dans un vrai navigateur.

const MOT_DE_PASSE = 'motdepasse123';

// Adresse unique à chaque test, pour pouvoir relancer les tests sans conflit d'email
function adresseUnique(): string {
  return `e2e-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`;
}

describe('Parcours critiques DataShare', () => {
  it('inscription, envoi d\u2019un fichier et création du lien', () => {
    cy.visit('/register');
    cy.get('#email').type(adresseUnique());
    cy.get('#password').type(MOT_DE_PASSE);
    cy.contains('button', 'Créer mon compte').click();

    // Après inscription, l'utilisateur arrive sur sa page de fichiers
    cy.url().should('include', '/files');

    cy.get('#file').selectFile(
      { contents: Cypress.Buffer.from('bonjour DataShare'), fileName: 'note.txt' },
      { force: true }
    );
    cy.contains('button', 'Téléverser').click();

    cy.contains('Félicitations').should('be.visible');
    cy.get('#last-link').invoke('val').should('match', /\/share\/.+/);
    cy.contains('td', 'note.txt').should('be.visible');
  });

  it('refuse une connexion avec un mauvais mot de passe', () => {
    const email = adresseUnique();
    cy.request('POST', '/api/auth/register', { email, password: MOT_DE_PASSE });

    cy.visit('/login');
    cy.get('#email').type(email);
    cy.get('#password').type('mauvais-mot-de-passe');
    cy.contains('button', 'Se connecter').click();

    cy.get('[role="alert"]').should('contain', 'Email ou mot de passe incorrect');
    cy.url().should('include', '/login');
  });

  it('un lien partagé ouvre la page de téléchargement, sans compte', () => {
    const email = adresseUnique();
    cy.visit('/register');
    cy.get('#email').type(email);
    cy.get('#password').type(MOT_DE_PASSE);
    cy.contains('button', 'Créer mon compte').click();
    cy.url().should('include', '/files');

    cy.get('#file').selectFile(
      { contents: Cypress.Buffer.from('partage public'), fileName: 'partage.txt' },
      { force: true }
    );
    cy.contains('button', 'Téléverser').click();
    cy.get('#last-link').invoke('val').then((lien) => {
      // On se déconnecte : la page de partage doit fonctionner sans compte
      cy.clearLocalStorage();
      cy.visit(String(lien));
      cy.contains('partage.txt').should('be.visible');
      cy.contains('a', 'Télécharger le fichier').should('have.attr', 'href').and('include', '/download');
    });
  });
});

