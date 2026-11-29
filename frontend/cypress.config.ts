import { defineConfig } from 'cypress';

export default defineConfig({
  e2e: {
    // Le front doit tourner (npm start) et l’API aussi (php artisan serve --port=8086)
    baseUrl: 'http://localhost:4200',
    specPattern: 'cypress/e2e/**/*.cy.ts',
    supportFile: false,
    video: false
  }
});
