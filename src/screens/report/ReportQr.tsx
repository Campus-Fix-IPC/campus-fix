import { useRef, useState } from 'react';
import { useIsFocused } from 'expo-router';
import { CameraView, useCameraPermissions, type BarcodeScanningResult } from 'expo-camera';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';

import { ArrowButton, Button, QrFrame } from '@/components';
import { parseLocationQr, type LocationSelection } from '@/data/locations';
import { Feedback, styles } from '@/screens/Screen';
import { spacing } from '@/theme';

import { prepareQrDecoder } from './prepareQrDecoder';

export function ReportQr({ onLocation, onManual }: {
    onLocation: (location: LocationSelection) => void;
    onManual: () => void;
}) {
    const [permission, requestPermission] = useCameraPermissions();
    const [active, setActive] = useState(false);
    const [error, setError] = useState('');
    const [starting, setStarting] = useState(false);
    const scanned = useRef(false);
    const { width } = useWindowDimensions();
    const focused = useIsFocused();

    async function startCamera() {
        if (starting) return;
        setStarting(true);
        setError('');
        try {
            const result = permission?.granted ? permission : await requestPermission();
            if (!result.granted) {
                setError('Autorize a câmara nas definições do dispositivo ou indique a localização manualmente.');
                return;
            }
            await prepareQrDecoder();
            scanned.current = false;
            setActive(true);
        } catch {
            setError('A câmara não está disponível. Pode indicar a localização manualmente.');
        } finally {
            setStarting(false);
        }
    }

    function scan({ data }: BarcodeScanningResult) {
        if (scanned.current) return;
        scanned.current = true;
        const location = parseLocationQr(data);
        if (location) {
            onLocation(location);
        } else {
            setActive(false);
            setError('Código QR não reconhecido. Leia um código do Campus Fix ou indique a localização manualmente.');
        }
    }

    return (
        <>
            <View style={styles.group}>
                <Text accessibilityRole="header" style={styles.heading}>Ler código QR</Text>
                <Text style={styles.muted}>Enquadre o código QR afixado na sala ou zona.</Text>
            </View>
            <QrFrame size={Math.min(264, width - spacing.xl * 2)} style={qrStyles.frame}>
                {active && focused ? <CameraView style={StyleSheet.absoluteFill} facing="back"
                    barcodeScannerSettings={{ barcodeTypes: ['qr'] }} onBarcodeScanned={scan}
                    onMountError={() => {
                        setActive(false);
                        setError('Não foi possível abrir a câmara. Pode indicar a localização manualmente.');
                    }} /> : null}
            </QrFrame>
            {error ? <Feedback error>{error}</Feedback> : null}
            {!active ? <Button title={starting ? 'A abrir câmara…' : 'Abrir câmara'} disabled={starting} onPress={startCamera} /> : null}
            <ArrowButton title="Continuar sem QR code" variant="secondary" onPress={onManual} />
        </>
    );
}

const qrStyles = StyleSheet.create({ frame: { alignSelf: 'center' } });
