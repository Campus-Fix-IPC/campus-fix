import { router } from 'expo-router';
import { Text, View } from 'react-native';

import { ArrowButton } from '@/components';
import { useCampus } from '@/data/useCampus';
import { styles } from '@/screens/Screen';
import { SessionScreen } from '@/screens/SessionScreen';

export default function HomeScreen() {
    const { user } = useCampus();

    return (
        <SessionScreen>
            <View style={styles.group}>
                <Text accessibilityRole="header" style={styles.heading}>Página inicial</Text>
                <Text style={styles.muted}>{user?.name}</Text>
            </View>
            <View style={styles.group}>
                <ArrowButton title="Reportar ocorrência" onPress={() => router.push('/reportar')} />
                <ArrowButton title="Consultar ocorrências" variant="secondary" onPress={() => router.push('/ocorrencias')} />
                <ArrowButton title="Minhas ocorrências" variant="secondary" onPress={() => router.push('/minhas-ocorrencias')} />
            </View>
        </SessionScreen>
    );
}
