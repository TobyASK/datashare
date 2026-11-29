// Mêmes règles que l'API : 1 Go au maximum, pas d'exécutables
export const MAX_SIZE_BYTES = 1024 * 1024 * 1024;
const FORBIDDEN_EXTENSIONS = ['exe', 'bat', 'cmd', 'com', 'scr', 'msi', 'ps1', 'sh', 'vbs', 'js', 'jar'];

/** Message à afficher si le fichier est refusé, sinon null. */
export function fileError(name: string, size: number): string | null {
  // Les points et espaces de fin sont ignorés : Windows les supprime à l'enregistrement
  const extension = name.replace(/[. ]+$/, '').split('.').pop()?.toLowerCase() ?? '';
  if (FORBIDDEN_EXTENSIONS.includes(extension)) {
    return 'Ce type de fichier n’est pas autorisé (exécutable ou script).';
  }
  if (size > MAX_SIZE_BYTES) {
    return 'La taille des fichiers est limitée à 1 Go.';
  }
  return null;
}
