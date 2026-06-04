import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

export default function KnowledgeTreeScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.text}>知识树 — 开发中</Text>
    </View>
  );
}
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0f0f1a', justifyContent: 'center', alignItems: 'center' },
  text: { fontSize: 18, color: '#888' },
});
