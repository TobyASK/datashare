<?php

namespace Tests\Feature;

use App\Models\StoredFile;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class FileTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        Storage::fake('uploads');
    }

    private function connecte(string $email = 'alice@example.com'): string
    {
        return $this->postJson('/api/auth/register', ['email' => $email, 'password' => 'motdepasse123'])
            ->json('token');
    }

    private function envoie(string $token, string $nom = 'rapport.txt', array $donnees = []): \Illuminate\Testing\TestResponse
    {
        return $this->withHeaders(['Authorization' => 'Bearer '.$token])
            ->post('/api/files', array_merge([
                'file' => UploadedFile::fake()->createWithContent($nom, 'contenu du test'),
            ], $donnees));
    }

    public function test_envoi_cree_le_fichier_et_son_lien(): void
    {
        $token = $this->connecte();

        $this->envoie($token, 'rapport.txt', ['expirationDays' => 3])
            ->assertCreated()
            ->assertJson(['originalName' => 'rapport.txt', 'sizeBytes' => 15]);

        $file = StoredFile::firstOrFail();
        $this->assertSame(43, strlen($file->share_token));
        Storage::disk('uploads')->assertExists($file->stored_name);
    }

    public function test_executable_est_refuse(): void
    {
        $token = $this->connecte();

        $this->envoie($token, 'virus.exe')->assertStatus(422);
        $this->assertDatabaseCount('files', 0);
    }

    public function test_executable_suivi_d_un_point_est_refuse(): void
    {
        $token = $this->connecte();

        $this->envoie($token, 'virus.exe.')->assertStatus(422);
        $this->envoie($token, 'virus.bat . .')->assertStatus(422);
        $this->assertDatabaseCount('files', 0);
    }

    public function test_duree_hors_de_1_a_7_jours_est_refusee(): void
    {
        $token = $this->connecte();

        $this->envoie($token, 'rapport.txt', ['expirationDays' => 8])->assertStatus(422);
    }

    public function test_envoi_sans_token_renvoie_401(): void
    {
        $this->post('/api/files', ['file' => UploadedFile::fake()->create('a.txt', 1)])
            ->assertUnauthorized();
    }

    public function test_historique_indique_l_etat_et_montre_les_expires_a_la_demande(): void
    {
        $token = $this->connecte();
        $this->envoie($token, 'ancien.txt');
        $this->envoie($token, 'recent.txt');
        StoredFile::where('original_name', 'ancien.txt')->update(['expires_at' => now()->subDay()]);
        $entetes = ['Authorization' => 'Bearer '.$token];

        $this->getJson('/api/files', $entetes)
            ->assertJsonCount(1)
            ->assertJsonPath('0.originalName', 'recent.txt')
            ->assertJsonPath('0.expired', false);

        $this->getJson('/api/files?expired=1', $entetes)
            ->assertJsonCount(2)
            ->assertJsonFragment(['originalName' => 'ancien.txt', 'expired' => true]);
    }

    public function test_historique_ne_montre_que_les_fichiers_de_l_utilisateur(): void
    {
        $alice = $this->connecte('alice@example.com');
        $bob = $this->connecte('bob@example.com');
        $this->envoie($alice, 'alice.txt');
        $this->envoie($bob, 'bob.txt');

        $this->withHeaders(['Authorization' => 'Bearer '.$alice])
            ->getJson('/api/files')
            ->assertOk()
            ->assertJsonCount(1)
            ->assertJsonPath('0.originalName', 'alice.txt');
    }

    public function test_suppression_d_un_fichier_d_un_autre_renvoie_404(): void
    {
        $alice = $this->connecte('alice@example.com');
        $bob = $this->connecte('bob@example.com');
        $id = $this->envoie($alice)->json('id');

        $this->withHeaders(['Authorization' => 'Bearer '.$bob])
            ->deleteJson('/api/files/'.$id)
            ->assertNotFound();

        $this->assertDatabaseCount('files', 1);
    }

    public function test_suppression_supprime_le_fichier_et_le_lien(): void
    {
        $token = $this->connecte();
        $reponse = $this->envoie($token)->json();

        $this->withHeaders(['Authorization' => 'Bearer '.$token])
            ->deleteJson('/api/files/'.$reponse['id'])
            ->assertNoContent();

        $this->getJson('/api/share/'.$reponse['shareToken'])->assertNotFound();
    }

    public function test_lien_public_donne_les_informations_puis_le_contenu(): void
    {
        $token = $this->connecte();
        $share = $this->envoie($token)->json('shareToken');

        $this->getJson('/api/share/'.$share)
            ->assertOk()
            ->assertJson(['originalName' => 'rapport.txt', 'sizeBytes' => 15]);

        $this->get('/api/share/'.$share.'/download')
            ->assertOk()
            ->assertHeader('Content-Disposition', 'attachment; filename=rapport.txt');
    }

    public function test_lien_inconnu_renvoie_404(): void
    {
        $this->getJson('/api/share/jeton-inconnu')->assertNotFound();
    }

    public function test_lien_expire_renvoie_410(): void
    {
        $token = $this->connecte();
        $share = $this->envoie($token)->json('shareToken');
        StoredFile::where('share_token', $share)->update(['expires_at' => now()->subDay()]);

        $this->getJson('/api/share/'.$share)->assertStatus(410);
        $this->get('/api/share/'.$share.'/download')->assertStatus(410);
    }

    public function test_purge_supprime_les_fichiers_expires(): void
    {
        $token = $this->connecte();
        $share = $this->envoie($token)->json('shareToken');
        StoredFile::where('share_token', $share)->update(['expires_at' => now()->subDay()]);

        $this->artisan('files:purge-expired')->assertSuccessful();

        $this->assertDatabaseCount('files', 0);
    }
}