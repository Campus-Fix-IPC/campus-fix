import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';

import { colors, radius, spacing, typography } from '@/theme';

export function Screen({ header, footer, children, contentStyle }: {
    header?: ReactNode;
    footer?: ReactNode;
    children: ReactNode;
    contentStyle?: ViewStyle;
}) {
    const edges: Edge[] = ['left', 'right'];
    if (!header) edges.push('top');
    if (!footer) edges.push('bottom');

    return (
        <SafeAreaView style={styles.screen} edges={edges}>
            {header}
            <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
                <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.content, contentStyle]}>
                    {children}
                </ScrollView>
            </KeyboardAvoidingView>
            {footer}
        </SafeAreaView>
    );
}

export function Panel({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
    return <View style={[styles.panel, style]}>{children}</View>;
}

export function Feedback({ children, error = false }: { children: string; error?: boolean }) {
    return (
        <Text accessibilityLiveRegion="polite" role={error ? 'alert' : 'status'} style={[styles.body, error ? styles.error : styles.success]}>
            {children}
        </Text>
    );
}

export const styles = StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.surface.subtle },
    content: {
        flexGrow: 1,
        width: '100%',
        maxWidth: 760,
        alignSelf: 'center',
        padding: spacing.xl,
        paddingBottom: spacing['3xl'],
        gap: spacing.xl,
    },
    panel: {
        padding: spacing.l,
        gap: spacing.m,
        borderWidth: 1,
        borderColor: colors.border.default,
        borderRadius: radius.lg,
        backgroundColor: colors.surface.page,
    },
    heading: { ...typography.pageTitle, color: colors.text.primary },
    sectionTitle: { ...typography.sectionTitle, color: colors.text.primary },
    strong: { ...typography.bodyStrong, color: colors.text.primary },
    body: { ...typography.body, color: colors.text.primary },
    muted: { ...typography.body, color: colors.text.secondary },
    group: { gap: spacing.s },
    error: { color: colors.status.error },
    success: { color: colors.status.success },
});
