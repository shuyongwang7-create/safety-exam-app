import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Modal } from 'react-native';
import apiClient from '../api/client';

const CATEGORIES: Record<string, string> = {
  all: '全部', law: '法律', regulation: '行政法规', rule: '部门规章',
  national_std: '国家标准', industry_std: '行业标准',
};

export default function RegulationScreen() {
  const [regulations, setRegulations] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [selected, setSelected] = useState<any>(null);

  useEffect(() => { loadRegulations(); }, [category]);

  const loadRegulations = async () => {
    const params: any = { limit: 50 };
    if (category !== 'all') params.category = category;
    if (search) params.search = search;
    const { data } = await apiClient.get('/regulations', { params });
    setRegulations(data);
  };

  return (
    <View style={styles.container}>
      <TextInput style={styles.search} placeholder="🔍 搜索法规、标准、文号..." placeholderTextColor="#666"
        value={search} onChangeText={setSearch} onSubmitEditing={loadRegulations} />

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.cats}>
        {Object.entries(CATEGORIES).map(([k, v]) => (
          <TouchableOpacity key={k} style={[styles.catTab, category === k && styles.catActive]} onPress={() => setCategory(k)}>
            <Text style={[styles.catText, category === k && styles.catTextActive]}>{v}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <ScrollView style={styles.list}>
        {regulations.map((r: any) => (
          <TouchableOpacity key={r.id} style={styles.item} onPress={() => setSelected(r)}>
            <Text style={styles.itemTitle} numberOfLines={2}>{r.title}</Text>
            <Text style={styles.itemMeta}>{r.doc_number || ''} · {r.effective_date || ''}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <Modal visible={!!selected} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modal}>
            <TouchableOpacity style={{ alignSelf: 'flex-end' }} onPress={() => setSelected(null)}>
              <Text style={{ color: '#ef5350', fontSize: 16 }}>关闭</Text>
            </TouchableOpacity>
            {selected && (
              <>
                <Text style={styles.modalTitle}>{selected.title}</Text>
                <Text style={styles.modalMeta}>文号：{selected.doc_number} | 生效：{selected.effective_date}</Text>
                <ScrollView style={{ maxHeight: 400, marginTop: 12 }}>
                  <Text style={styles.modalContent}>{selected.full_text}</Text>
                </ScrollView>
              </>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0f0f1a' },
  search: { backgroundColor: '#1a1a2e', color: '#fff', margin: 12, padding: 14, borderRadius: 10, fontSize: 15, borderWidth: 1, borderColor: '#333' },
  cats: { maxHeight: 44, paddingHorizontal: 12, marginBottom: 8 },
  catTab: { paddingHorizontal: 14, paddingVertical: 8, marginRight: 8, borderRadius: 16, backgroundColor: '#16213e' },
  catActive: { backgroundColor: '#ce93d8' },
  catText: { color: '#aaa', fontSize: 13 },
  catTextActive: { color: '#000', fontWeight: 'bold' },
  list: { flex: 1, paddingHorizontal: 12 },
  item: { backgroundColor: '#1a1a2e', padding: 16, borderRadius: 10, marginBottom: 8 },
  itemTitle: { color: '#ddd', fontSize: 14, fontWeight: '600' },
  itemMeta: { color: '#888', fontSize: 12, marginTop: 4 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.8)', justifyContent: 'flex-end' },
  modal: { backgroundColor: '#1a1a2e', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 24, maxHeight: '80%' },
  modalTitle: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
  modalMeta: { color: '#888', fontSize: 12, marginTop: 4 },
  modalContent: { color: '#ccc', fontSize: 14, lineHeight: 22 },
});
