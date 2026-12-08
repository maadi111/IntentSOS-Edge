import React from 'react';
import { Text, TextProps, StyleSheet } from 'react-native';
import { colors, fontFamily } from '../theme';
import { useLang } from '../i18n';

type Props = TextProps & { size?: number; weight?: '400' | '500' | '600' | '700'; color?: string };

/** App text: system font, RTL-aware for Urdu. */
export function T({ size = 16, weight = '400', color = colors.ink, style, ...rest }: Props) {
  const { rtl } = useLang();
  return (
    <Text
      {...rest}
      style={[
        { fontFamily, fontSize: size, fontWeight: weight, color, lineHeight: Math.round(size * (rtl ? 1.6 : 1.3)) },
        rtl && styles.rtl,
        style,
      ]}
    />
  );
}
const styles = StyleSheet.create({ rtl: { writingDirection: 'rtl', textAlign: 'right' } });
