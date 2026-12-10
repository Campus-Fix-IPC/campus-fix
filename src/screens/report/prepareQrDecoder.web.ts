import { prepareZXingModule } from 'barcode-detector/ponyfill';
import { Asset } from 'expo-asset';
import readerAsset from 'zxing-wasm/reader/zxing_reader.wasm';

export async function prepareQrDecoder() {
    const { BarcodeDetector } = globalThis as { BarcodeDetector?: unknown };
    if (typeof BarcodeDetector === 'function') return;

    const asset = Asset.fromModule(readerAsset);
    await prepareZXingModule({
        overrides: { locateFile: () => asset.uri },
        fireImmediately: true,
    });
}
