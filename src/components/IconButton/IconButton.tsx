import { useState } from 'react';
import { Pressable, StyleSheet, Text, type StyleProp, type ViewStyle } from 'react-native';

import { Icon, type IconName } from '@/components/Icon/Icon';
import { colors, fonts, radius } from '@/theme';

// Figma: Botão fechar modal 535:1348 (variant 'outline'),
// Controlo de câmara 535:1361 — Lanterna 535:1362 / Alternar câmara 535:1364 (variant 'subtle')
export type IconButtonVariant = 'outline' | 'subtle';

type Props = {
    icon: IconName;
    accessibilityLabel: string;
    onPress?: () => void;
    variant?: IconButtonVariant;
    /** Estado ligado (ex.: lanterna acesa). Quando definido, o botão comporta-se como toggle. */
    selected?: boolean;
    expanded?: boolean;
    badge?: number;
    disabled?: boolean;
    size?: number;
    style?: StyleProp<ViewStyle>;
};

export function IconButton({
    icon,
    accessibilityLabel,
    onPress,
    variant = 'outline',
    selected,
    expanded,
    badge = 0,
    disabled = false,
    size = 56,
    style,
}: Props) {
    const [hovered, setHovered] = useState(false);

    return (
        <Pressable
            accessibilityRole="button"
            accessibilityLabel={accessibilityLabel}
            accessibilityState={{ disabled, selected }}
            aria-expanded={expanded}
            disabled={disabled}
            onPress={onPress}
            onHoverIn={() => setHovered(true)}
            onHoverOut={() => setHovered(false)}
            style={({ pressed }) => [
                styles.base,
                { width: size, height: size },
                variant === 'outline' ? styles.outline : styles.subtle,
                (hovered || selected || expanded) && styles.hovered,
                pressed && styles.pressed,
                disabled && styles.disabled,
                style,
            ]}
        >
            <Icon name={icon} size={24} color={selected ? colors.brand.primary : colors.text.primary} />
            {badge > 0 ? <Text aria-hidden style={styles.badge}>{badge}</Text> : null}
        </Pressable>
    );
}

const styles = StyleSheet.create({
    base: {
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
    },
    outline: {
        backgroundColor: colors.surface.field,
        borderWidth: 1.5,
        borderColor: colors.border.field,
        borderRadius: radius.md,
    },
    subtle: {
        backgroundColor: colors.surface.subtle,
        borderWidth: 1,
        borderColor: colors.border.default,
        // Figma usa 7px neste controlo (sem token equivalente)
        borderRadius: 7,
    },
    hovered: {
        backgroundColor: colors.brand.softBg,
        borderColor: colors.brand.primary,
    },
    pressed: {
        backgroundColor: colors.brand.pressedBg,
        borderColor: colors.brand.primaryDark,
    },
    badge: {
        position: 'absolute', top: 2, right: 2, minWidth: 17, paddingHorizontal: 3,
        backgroundColor: colors.brand.primary, color: colors.text.inverse, borderRadius: radius.full,
        fontFamily: fonts.bold, fontSize: 11, lineHeight: 17, textAlign: 'center',
    },
    disabled: {
        opacity: 0.5,
    },
});
