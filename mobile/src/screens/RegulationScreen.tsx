import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Modal } from 'react-native';
import apiClient from '../api/client';

const CATEGORIES: Record<string, string> = {
  all: '全部', law: '法律', regulation: '行政法规', rule: '部门规章', national_std: '国标', industry_std: '行标',
};

export default function RegulationScreen() {
  const [regulations, setRegulations] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [selected, setSelected] = useState<any>(null);

  useEffect(() => { load(); }, [category]);

  const load = async () => {
    const params: any = { limit: 50 };
    if (category !== 'all') params.category = category;
    if (search) params.search = search;
    const { data } = await apiClient.get('/regulations', { params });
    setRegulations(data);
  };

  return (
    <View style={s.container}>
      <View style={s.searchBar}>
        <TextInput style={s.search} placeholder="搜索法规、标准、文号..." placeholderTextColor="#bbb"
          value={search} onChangeText={setSearch} onSubmitEditing={load} />
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.cats}>
        {Object.entries(CATEGORIES).map(([k, v]) => (
          <TouchableOpacity key={k} style={[s.cat, category === k && s.catActive]} onPress={() => setCategory(k)} activeOpacity={0.7}>
            <Text style={[s.catText, category === k && s.catActiveText]}>{v}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <ScrollView style={s.list}>
        {regulations.map((r: any) => (
          <TouchableOpacity key={r.id} style={s.item} onPress={() => setSelected(r)} activeOpacity={0.7}>
            <Text style={s.itemTitle} numberOfLines={2}>{r.title}</Text>
            <Text style={s.itemMeta}>{r.doc_number || ''} · 生效 {r.effective_date || ''}</Text>
          </TouchableOpacity>
        ))}
        {regulations.length === 0 && <Text style={s.empty}>暂无匹配法规</Text>}
      </ScrollView>

      <Modal visible={!!selected} animationType="slide" transparent>
        <View style={s.modalOverlay}>
          <View style={s.modal}>
            <TouchableOpacity onPress={() => setSelected(null)} style={{ alignSelf: 'flex-end', padding: 4 }}>
              <Text style={{ color: '#FF3B30', fontSize: 16 }}>关闭</Text>
            </TouchableOpacity>
            {selected && (
              <ScrollView style={{ maxHeight: 400 }}>
                <Text style={s.modalTitle}>{selected.title}</Text>
                <Text style={s.modalMeta}>文号：{selected.doc_number} · 生效：{selected.effective_date}</Text>
                <View style={s.divider} />
                <Text style={s.modalContent}>{selected.full_text}</Text>
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F6FA' },
  searchBar: { backgroundColor: '#fff', padding: 12, borderBottomWidth: 1, borderBottomColor: '#E8E8ED' },
  search: { backgroundColor: '#F5F6FA', borderRadius: 10, padding: 12, fontSize: 15, color: '#1A1A2E' },
  cats: { maxHeight: 44, paddingHorizontal: 12, paddingVertical: 8 },
  cat: { paddingHorizontal: 14, paddingVertical: 7, marginRight: 8, borderRadius: 16, backgroundColor: '#fff' },
  catActive: { backgroundColor: '#1E6FFF' },
  catText: { color: '#888', fontSize: 13, fontWeight: '500' },
  catActiveText: { color: '#fff', fontWeight: '700' },
  list: { flex: 1, padding: 12 },
  item: { backgroundColor: '#fff', padding: 16, borderRadius: 12, marginBottom: 8 },
  itemTitle: { color: '#1A1A2E', fontSize: 14, fontWeight: '600', lineHeight: 20 },
  itemMeta: { color: '#999', fontSize: 12, marginTop: 6 },
  empty: { color: '#999', textAlign: 'center', marginTop: 40, fontSize: 14 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modal: { backgroundColor: '#fff', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 24, maxHeight: '80%' },
  modalTitle: { fontSize: 18, fontWeight: '700', color: '#1A1A2E', marginBottom: 6 },
  modalMeta: { color: '#999', fontSize: 12, marginBottom: 12 },
  divider: { height: 1, backgroundColor: '#E8E8ED', marginBottom: 14 },
  modalContent: { color: '#444', fontSize: 14, lineHeight: 24 },
});
