import { useState } from 'react';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { Image, Platform, StyleSheet, Text, View } from 'react-native';

import { ArrowButton, IconButton, Select, TextField, UploadButton } from '@/components';
import { categoryLabels, type Category } from '@/data/occurrences';
import { Feedback, Panel, styles } from '@/screens/Screen';
import { colors, radius, spacing } from '@/theme';

const categoryOptions = (Object.keys(categoryLabels) as Category[]).map((value) => ({ value, label: categoryLabels[value] }));
const maxPhotos = 3;
const maxEdge = 1024;

async function preparePhoto(asset: ImagePicker.ImagePickerAsset) {
    const context = ImageManipulator.manipulate(asset.uri);
    const web = Platform.OS === 'web';
    try {
        if (Math.max(asset.width, asset.height) > maxEdge) {
            context.resize(asset.width >= asset.height ? { width: maxEdge } : { height: maxEdge });
        }
        const image = await context.renderAsync();
        try {
            const result = await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.7, base64: web });
            if (!web) return result.uri;
            URL.revokeObjectURL(result.uri);
            if (!result.base64) throw new Error('A fotografia ficou indisponível.');
            return `data:image/jpeg;base64,${result.base64}`;
        } finally {
            image.release();
        }
    } finally {
        context.release();
        if (web && asset.uri.startsWith('blob:')) URL.revokeObjectURL(asset.uri);
    }
}

export function ReportDetails({ category, description, photos, attaching, onCategory, onDescription,
    onPhotos, onAttaching, onContinue }: {
    category: Category | null;
    description: string;
    photos: string[];
    attaching: boolean;
    onCategory: (category: Category) => void;
    onDescription: (description: string) => void;
    onPhotos: (photos: string[]) => void;
    onAttaching: (attaching: boolean) => void;
    onContinue: () => void;
}) {
    const [error, setError] = useState('');
    const [categoryOpen, setCategoryOpen] = useState(false);

    async function addPhotos(fromCamera: boolean) {
        const remaining = maxPhotos - photos.length;
        if (attaching || remaining <= 0) return;
        onAttaching(true);
        setError('');
        try {
            if (fromCamera && Platform.OS !== 'web') {
                const permission = await ImagePicker.requestCameraPermissionsAsync();
                if (!permission.granted) {
                    setError('Autorize a câmara nas definições do dispositivo ou escolha uma fotografia da galeria.');
                    return;
                }
            }
            const result = fromCamera
                ? await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.9 })
                : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'],
                    allowsMultipleSelection: remaining > 1, selectionLimit: remaining });
            if (result.canceled) return;
            const prepared = await Promise.allSettled(result.assets.slice(0, remaining).map(preparePhoto));
            const nextPhotos = prepared.flatMap((entry) => entry.status === 'fulfilled' ? [entry.value] : []);
            onPhotos([...new Set([...photos, ...nextPhotos])]);
            if (result.assets.length > remaining) setError(`Pode anexar até ${maxPhotos} fotografias.`);
            else if (nextPhotos.length !== prepared.length) setError('Não foi possível preparar todas as fotografias.');
        } catch {
            setError('Não foi possível obter a fotografia. Tente novamente ou continue sem anexos.');
        } finally {
            onAttaching(false);
        }
    }

    return (
        <>
            <Text accessibilityRole="header" style={styles.heading}>Detalhes da ocorrência</Text>
            <Panel style={categoryOpen ? { zIndex: 1 } : undefined}>
                <Select label="Categoria" options={categoryOptions} value={category} onChange={onCategory}
                    open={categoryOpen} onOpenChange={setCategoryOpen} />
                <TextField label="Descrição" variant="textarea" maxLength={2000}
                    placeholder="Descreva o problema encontrado" value={description} onChangeText={onDescription} />
            </Panel>
            <Panel>
                <Text accessibilityRole="header" style={styles.sectionTitle}>Fotografias</Text>
                <Text style={styles.muted}>{photos.length} de {maxPhotos} fotografias opcionais</Text>
                <View style={photoStyles.actions}>
                    <UploadButton label="Anexar foto" style={photoStyles.upload} disabled={attaching || photos.length >= maxPhotos}
                        onPress={() => addPhotos(false)} />
                    <IconButton icon="camera" accessibilityLabel="Tirar fotografia" disabled={attaching || photos.length >= maxPhotos}
                        onPress={() => addPhotos(true)} />
                </View>
                {attaching ? <Text style={styles.muted} accessibilityLiveRegion="polite">A preparar fotografias…</Text> : null}
                {error ? <Feedback error>{error}</Feedback> : null}
                <View style={photoStyles.photos}>
                    {photos.map((uri, index) => (
                        <View key={uri} style={styles.group}>
                            <Image source={{ uri }} style={photoStyles.thumbnail} accessibilityLabel={`Anexo ${index + 1}`} />
                            <IconButton icon="close" accessibilityLabel={`Remover fotografia ${index + 1}`} disabled={attaching}
                                onPress={() => { onPhotos(photos.filter((value) => value !== uri)); setError(''); }} />
                        </View>
                    ))}
                </View>
            </Panel>
            <ArrowButton title="Rever ocorrência" disabled={attaching || !category || !description.trim()} onPress={onContinue} />
        </>
    );
}

const photoStyles = StyleSheet.create({
    actions: { flexDirection: 'row', alignItems: 'center', gap: spacing.m, flexWrap: 'wrap' },
    upload: { maxWidth: '100%' },
    photos: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.m },
    thumbnail: { width: 96, height: 72, borderRadius: radius.md, backgroundColor: colors.surface.subtle },
});
