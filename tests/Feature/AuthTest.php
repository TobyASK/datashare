<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AuthTest extends TestCase
{
    use RefreshDatabase;

    private array $compte = ['email' => 'alice@example.com', 'password' => 'motdepasse123'];

    public function test_inscription_cree_le_compte_et_renvoie_un_token(): void
    {
        $this->postJson('/api/auth/register', $this->compte)
            ->assertCreated()
            ->assertJsonStructure(['token', 'email'])
            ->assertCookie('datashare_token');

        $this->assertDatabaseHas('users', ['email' => 'alice@example.com']);
    }

    public function test_le_mot_de_passe_est_stocke_hache(): void
    {
        $this->postJson('/api/auth/register', $this->compte);

        $user = User::where('email', 'alice@example.com')->firstOrFail();
        $this->assertNotSame('motdepasse123', $user->password);
    }

    public function test_l_email_est_mis_en_minuscules(): void
    {
        $this->postJson('/api/auth/register', ['email' => '  Bob@Mail.com ', 'password' => 'motdepasse123'])
            ->assertCreated()
            ->assertJson(['email' => 'bob@mail.com']);
    }

    public function test_email_deja_utilise_renvoie_409(): void
    {
        $this->postJson('/api/auth/register', $this->compte)->assertCreated();

        $this->postJson('/api/auth/register', $this->compte)->assertStatus(409);
    }

    public function test_donnees_invalides_renvoient_422(): void
    {
        $this->postJson('/api/auth/register', ['email' => 'pas-un-email', 'password' => 'motdepasse123'])
            ->assertStatus(422);
        $this->postJson('/api/auth/register', ['email' => 'bob@mail.com', 'password' => 'court'])
            ->assertStatus(422);
    }

    public function test_connexion_avec_bon_mot_de_passe(): void
    {
        $this->postJson('/api/auth/register', $this->compte);

        $this->postJson('/api/auth/login', $this->compte)
            ->assertOk()
            ->assertJsonStructure(['token']);
    }

    public function test_connexion_avec_mauvais_mot_de_passe_renvoie_401(): void
    {
        $this->postJson('/api/auth/register', $this->compte);

        $this->postJson('/api/auth/login', ['email' => $this->compte['email'], 'password' => 'mauvais-mdp'])
            ->assertUnauthorized();
    }

    public function test_route_protegee_sans_token_renvoie_401(): void
    {
        $this->getJson('/api/auth/me')->assertUnauthorized();
    }

    public function test_route_protegee_avec_token_valide(): void
    {
        $token = $this->postJson('/api/auth/register', $this->compte)->json('token');

        $this->getJson('/api/auth/me', ['Authorization' => 'Bearer '.$token])
            ->assertOk()
            ->assertJson(['email' => $this->compte['email']]);
    }

    public function test_token_falsifie_est_refuse(): void
    {
        $token = $this->postJson('/api/auth/register', $this->compte)->json('token');
        // On change le premier caractère de la signature : le dernier porte des bits ignorés au décodage
        [$entete, $contenu, $signature] = explode('.', $token);
        $signature[0] = $signature[0] === 'A' ? 'B' : 'A';
        $falsifie = $entete.'.'.$contenu.'.'.$signature;

        $this->getJson('/api/auth/me', ['Authorization' => 'Bearer '.$falsifie])
            ->assertUnauthorized();
    }
}