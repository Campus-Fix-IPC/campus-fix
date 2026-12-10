import { Directory, File, Paths } from 'expo-file-system';

export async function persistReportPhotos(uris: readonly string[]) {
    const savedFiles: File[] = [];

    function discard() {
        for (const file of savedFiles) {
            try {
                if (file.exists) file.delete();
            } catch (error) {
                console.warn('Não foi possível limpar a fotografia local.', error);
            }
        }
    }

    try {
        if (uris.length) {
            const directory = new Directory(Paths.document, 'occurrence-photos');
            directory.create({ idempotent: true, intermediates: true });
            for (const uri of uris) {
                const source = new File(uri);
                const destination = new File(directory, source.name);
                savedFiles.push(destination);
                await source.copy(destination);
            }
        }
        return { uris: savedFiles.map((file) => file.uri), discard };
    } catch (error) {
        discard();
        throw error;
    }
}
