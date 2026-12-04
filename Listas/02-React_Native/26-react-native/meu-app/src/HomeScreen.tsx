import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
export default function HomeScreen() {
  return (
    <View style={styles.container}>
      <View style={styles.icon}><Ionicons name="apps-outline" size={34} color="#fff" /></View>
      <Text style={styles.title}>Central de aplicativos</Text>
      <View style={styles.line} />
      <Text style={styles.text}>Abra o menu lateral para acessar os três sistemas de gerenciamento.</Text>
      <Text style={styles.hint}>Deslize da esquerda para a direita ou toque no ícone de menu.</Text>
    </View>
  );
}
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F7FA', justifyContent: 'center', alignItems: 'center', padding: 28 },
  icon: { width: 68, height: 68, borderRadius: 22, backgroundColor: '#007AFF', alignItems: 'center', justifyContent: 'center', marginBottom: 20 },
  title: { fontSize: 23, fontWeight: '800', color: '#172033', textAlign: 'center' },
  line: { marginVertical: 25, height: 2, width: '75%', backgroundColor: '#007AFF' },
  text: { fontSize: 15, color: '#485568', textAlign: 'center', lineHeight: 23 },
  hint: { fontSize: 12, color: '#8A93A2', textAlign: 'center', marginTop: 15 },
});
