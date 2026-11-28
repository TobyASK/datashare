<?php

// Table des fichiers envoyés. Correspond à la table files de la version Java.
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('files', function (Blueprint $table) {
            $table->id();
            $table->foreignId('owner_id')->constrained('users')->cascadeOnDelete();
            $table->string('original_name', 255);
            $table->string('stored_name', 64)->unique();
            $table->unsignedBigInteger('size_bytes');
            $table->string('content_type', 255)->nullable();
            $table->string('share_token', 64)->unique();
            $table->timestamp('expires_at');
            $table->timestamp('created_at')->useCurrent();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('files');
    }
};