import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { Button } from '../components/Button';
import { T } from '../components/T';
import { useLang } from '../i18n';
import { Contact } from '../storage';
import { colors, fontFamily, radius } from '../theme';

const MAX = 5;

export function Contacts({ contacts, onChange }: { contacts: Contact[]; onChange: (c: Contact[]) => void }) {
  const { t } = useLang();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const valid = name.trim().length > 0 && phone.replace(/\D/g, '').length >= 7 && contacts.length < MAX;
  const add = () => {
    if (!valid) return;
    onChange([...contacts, { id: String(Date.now()), name: name.trim(), phone: phone.trim() }]);
    setName(''); setPhone('');
  };
  return (
    <ScrollView contentContainerStyle={styles.wrap} keyboardShouldPersistTaps="handled">
      <T size={34} weight="700" style={{ letterSpacing: -0.5 }}>{t('contacts')}</T>
      <T size={14} color={colors.sub} style={{ marginTop: 6, marginBottom: 18 }}>{t('contactsNote')}</T>

      <View style={styles.card}>
        {contacts.length === 0 ? <T size={15} color={colors.sub} style={{ paddingVertical: 16 }}>{t('noContacts')}</T> : null}
        {contacts.map((c, i) => (
          <View key={c.id} style={[styles.row, i > 0 && styles.sep]}>
            <View style={{ flex: 1 }}>
              <T size={16} weight="500">{c.name}</T>
              <T size={14} color={colors.sub}>{c.phone}</T>
            </View>
            <Pressable onPress={() => onChange(contacts.filter((x) => x.id !== c.id))} accessibilityRole="button" hitSlop={10}>
              <T size={14} color={colors.red}>{t('remove')}</T>
            </Pressable>
          </View>
        ))}
      </View>

      {contacts.length < MAX ? (
        <View style={{ marginTop: 22, gap: 10 }}>
          <TextInput value={name} onChangeText={setName} placeholder={t('name')} placeholderTextColor="#A5A5A9" style={[styles.field, { fontFamily }]} />
          <TextInput value={phone} onChangeText={setPhone} placeholder={t('phone')} placeholderTextColor="#A5A5A9" keyboardType="phone-pad" style={[styles.field, { fontFamily }]} />
          <Button title={t('add')} onPress={add} disabled={!valid} />
        </View>
      ) : null}
    </ScrollView>
  );
}
const styles = StyleSheet.create({
  wrap: { padding: 20, paddingTop: 12, paddingBottom: 40 },
  card: { backgroundColor: colors.card, borderRadius: radius.card, paddingHorizontal: 18 },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14 },
  sep: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line },
  field: { backgroundColor: colors.card, borderRadius: 14, paddingHorizontal: 16, height: 52, fontSize: 17, color: colors.ink, outlineStyle: 'none' as never },
});
