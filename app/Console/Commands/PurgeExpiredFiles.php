<?php

namespace App\Console\Commands;

use App\Models\StoredFile;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Storage;

// Supprime les fichiers expirés, sur le disque et en base (US10). Lancée chaque nuit.
class PurgeExpiredFiles extends Command
{
    protected $signature = 'files:purge-expired';

    protected $description = 'Supprime les fichiers dont la date d\'expiration est dépassée';

    public function handle(): int
    {
        $expired = StoredFile::where('expires_at', '<=', now())->get();

        foreach ($expired as $file) {
            Storage::disk('uploads')->delete($file->stored_name);
            $file->delete();
        }

        $this->info('Fichiers expirés supprimés : '.$expired->count());

        return self::SUCCESS;
    }
}