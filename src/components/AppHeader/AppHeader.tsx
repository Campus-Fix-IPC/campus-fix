import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon, type IconName } from '@/components/Icon';
import { Logo } from '@/components/Logo';
import { colors, fonts, radius, spacing } from '@/theme';

// Figma › Cabeçalho / Principal (535:1725)
// - 'logo'        Tipo=Logo (535:1726)
// - 'logo-logout' Tipo=Logo+Sair (535:1728)
// - 'back-logo'   Tipo=Voltar+Logo (535:1733)
// - 'back-title'  Tipo=Voltar+Título (535:1740)
export type AppHeaderVariant = 'logo' | 'logo-logout' | 'logo-profile' | 'back-logo' | 'back-title';

type Props = {
    variant?: AppHeaderVariant;
    // Usado apenas em 'back-title'.
    title?: string;
    onBack?: () => void;
    onLogout?: () => void;
    profileAction?: ReactNode;
    // Acrescenta o inset superior (status bar / notch) ao padding. Desligar se o ecrã já o tratar.
    safeArea?: boolean;
    style?: StyleProp<ViewStyle>;
};

const BUTTON_SIZE = 48;
const LOGO_HEIGHT = 42;
const DIVIDER_WIDTH = 1;

export function AppHeader({ variant = 'logo', title = '', onBack, onLogout, profileAction, safeArea = true, style }: Props) {
    const insets = useSafeAreaInsets();
    const topInset = safeArea ? insets.top : 0;
    const hasBack = variant === 'back-logo' || variant === 'back-title';
    const hasProfile = variant === 'logo-profile';
    const contentHeight = variant === 'back-title' ? 72 : 74;

    return (
        <View
            style={[
                styles.header,
                { minHeight: contentHeight + topInset, paddingTop: spacing.s + topInset },
                style,
            ]}
        >
            {hasBack ? <HeaderButton icon="back" accessibilityLabel="Voltar" onPress={onBack} /> : null}

            {variant === 'back-title' ? (
                <Text accessibilityRole="header" numberOfLines={2} style={styles.title}>
                    {title}
                </Text>
            ) : (
                <View style={styles.logoSlot}>
                    <Logo variant="campus-fix-shadow" height={LOGO_HEIGHT} />
                </View>
            )}

            {variant === 'logo-logout' ? (
                <HeaderButton icon="logout" accessibilityLabel="Sair" onPress={onLogout} />
            ) : hasProfile ? profileAction : null}
        </View>
    );
}

type HeaderButtonProps = {
    icon: IconName;
    accessibilityLabel: string;
    onPress?: () => void;
};

function HeaderButton({ icon, accessibilityLabel, onPress }: HeaderButtonProps) {
    const [hovered, setHovered] = useState(false);

    return (
        <Pressable
            accessibilityRole="button"
            accessibilityLabel={accessibilityLabel}
            hitSlop={4}
            onPress={onPress}
            onHoverIn={() => setHovered(true)}
            onHoverOut={() => setHovered(false)}
            style={({ pressed }) => [
                styles.button,
                hovered && styles.buttonHovered,
                pressed && styles.buttonPressed,
            ]}
        >
            <Icon name={icon} size={24} color={colors.text.primary} />
        </Pressable>
    );
}

const styles = StyleSheet.create({
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.m,
        paddingHorizontal: spacing.l,
        paddingBottom: spacing.s,
        backgroundColor: colors.surface.page,
        borderBottomWidth: DIVIDER_WIDTH,
        borderBottomColor: colors.border.default,
    },
    logoSlot: { flex: 1, alignItems: 'flex-start' },
    title: {
        flex: 1,
        // Figma: 16px SemiBold (sem token tipográfico equivalente)
        fontFamily: fonts.semibold,
        fontSize: 16,
        color: colors.text.primary,
    },
    button: {
        width: BUTTON_SIZE,
        height: BUTTON_SIZE,
        flexShrink: 0,
        borderRadius: radius.md,
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
    },
    buttonHovered: {
        backgroundColor: colors.surface.fieldHover,
    },
    buttonPressed: {
        backgroundColor: colors.surface.fieldPressed,
    },
});
