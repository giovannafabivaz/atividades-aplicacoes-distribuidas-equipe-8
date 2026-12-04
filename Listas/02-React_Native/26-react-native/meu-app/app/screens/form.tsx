import React, { useMemo, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useLocalSearchParams, useRouter, Stack } from 'expo-router';
import { Category, useData } from '../../src/DataContext';
import { config } from '../../src/config';

export default function FormScreen() {
  const params = useLocalSearchParams<{ category?: string; id?: string }>();
  const category = (params.category || 'agricultura') as Category;
  const id = params.id;
  const theme = config[category];
  const { records, add, update } = useData();
  const existing = useMemo(() => records[category].find(item => item.id === id), [records, category, id]);
  const [values, setValues] = useState<Record<string, string>>(existing?.fields || {});
  const router = useRouter();
  const save = () => {
    const missing = theme.fields.find(field => !values[field.key]?.trim());
    if (missing) { Alert.alert('Campos obrigatórios', `Preencha: ${missing.label}.`); return; }
    const title = values[theme.fields[0].key].trim();
    let subtitle = '';
    if (category === 'agricultura') subtitle = `${values.Categoria} • R$ ${values.Preço}/${values.Unidade}`;
    if (category === 'entregas') subtitle = `${values.Status} • ${values.Cliente}`;
    if (category === 'trocas') subtitle = `${values.Categoria} • ${values.Estado}`;
    const item = { title, subtitle, fields: values };
    if (id) update(category, id, item); else add(category, item);
    router.back();
  };
  return (
    <KeyboardAvoidingView style={styles.page} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Stack.Screen options={{ title: id ? `Editar ${theme.singular}` : `Novo ${theme.singular}` }} />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.title}>{id ? 'Atualizar cadastro' : 'Novo cadastro'}</Text>
        <Text style={styles.subtitle}>Preencha os campos para {id ? 'atualizar' : 'adicionar'} o registro.</Text>
        {theme.fields.map(field => (
          <View key={field.key} style={styles.field}>
            <Text style={styles.label}>{field.label} <Text style={styles.required}>*</Text></Text>
            <TextInput value={values[field.key] || ''} onChangeText={value => setValues(prev => ({ ...prev, [field.key]: value }))} placeholder={field.placeholder} placeholderTextColor="#A0A8B5" style={styles.input} />
          </View>
        ))}
        <TouchableOpacity style={[styles.save, { backgroundColor: theme.color }]} onPress={save}><Text style={styles.saveText}>{id ? 'Salvar alterações' : 'Cadastrar'}</Text></TouchableOpacity>
        <TouchableOpacity style={styles.cancel} onPress={() => router.back()}><Text style={styles.cancelText}>Cancelar</Text></TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#F5F7FA' }, content: { padding: 20, paddingBottom: 35 },
  title: { color: '#172033', fontSize: 23, fontWeight: '800' }, subtitle: { color: '#7B8494', fontSize: 13, marginTop: 5, marginBottom: 22 },
  field: { marginBottom: 15 }, label: { color: '#374151', fontSize: 13, fontWeight: '700', marginBottom: 7 }, required: { color: '#D14343' },
  input: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#E1E6ED', borderRadius: 12, paddingHorizontal: 14, paddingVertical: 13, color: '#172033', fontSize: 14 },
  save: { paddingVertical: 15, borderRadius: 12, alignItems: 'center', marginTop: 8 }, saveText: { color: '#fff', fontSize: 15, fontWeight: '800' },
  cancel: { paddingVertical: 14, alignItems: 'center' }, cancelText: { color: '#737D8C', fontWeight: '700' },
});
