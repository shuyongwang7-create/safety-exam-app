import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Modal, ActivityIndicator } from 'react-native';
import { knowledgeApi } from '../api/knowledge';
import type { Subject, ChapterTree, KnowledgePoint } from '../types';

const STAR_COLORS: Record<number, string> = { 5: '#FF3B30', 4: '#FF9500', 3: '#34C759', 2: '#007AFF', 1: '#999' };

function KnowledgeNode({ chapter, depth = 0, onSelectKP }: { chapter: ChapterTree; depth?: number; onSelectKP: (id: number) => void }) {
  const [expanded, setExpanded] = useState(depth < 1);

  return (
    <View style={{ marginLeft: depth * 12 }}>
      <TouchableOpacity style={kt.chapterRow} onPress={() => setExpanded(!expanded)} activeOpacity={0.6}>
        <Text style={kt.arrow}>{expanded ? '▾' : '▸'}</Text>
        <Text style={kt.chapterName}>{chapter.name}</Text>
        <View style={[kt.weight, { backgroundColor: chapter.exam_weight >= 5 ? '#FFE5E5' : '#E8F0FE' }]}>
          <Text style={{ color: chapter.exam_weight >= 5 ? '#FF3B30' : '#1E6FFF', fontSize: 10, fontWeight: '700' }}>权重{chapter.exam_weight}</Text>
        </View>
      </TouchableOpacity>
      {expanded && (
        <>
          {chapter.children?.map(c => <KnowledgeNode key={c.id} chapter={c} depth={depth + 1} onSelectKP={onSelectKP} />)}
          {chapter.knowledge_points?.map(kp => (
            <TouchableOpacity key={kp.id} style={kt.kpRow} onPress={() => onSelectKP(kp.id)} activeOpacity={0.6}>
              <View style={[kt.star, { backgroundColor: STAR_COLORS[kp.importance_star] || '#999' }]}>
                <Text style={kt.starText}>{kp.importance_star}★</Text>
              </View>
              <Text style={kt.kpTitle} numberOfLines={1}>{kp.title}</Text>
              <Text style={kt.kpArrow}>›</Text>
            </TouchableOpacity>
          ))}
        </>
      )}
    </View>
  );
}

const kt = StyleSheet.create({
  chapterRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, gap: 6 },
  arrow: { color: '#999', fontSize: 12, width: 16 },
  chapterName: { color: '#1A1A2E', fontSize: 14, fontWeight: '600', flex: 1 },
  weight: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8 },
  kpRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 7, paddingLeft: 28, gap: 8 },
  star: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6 },
  starText: { fontSize: 10, color: '#fff', fontWeight: '700' },
  kpTitle: { color: '#555', fontSize: 13, flex: 1 },
  kpArrow: { color: '#ccc', fontSize: 18 },
});

export default function KnowledgeTreeScreen() {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [selectedSubject, setSelectedSubject] = useState<number | null>(null);
  const [tree, setTree] = useState<ChapterTree[]>([]);
  const [selectedKP, setSelectedKP] = useState<KnowledgePoint | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => { knowledgeApi.getSubjects().then(setSubjects); }, []);
  useEffect(() => { if (subjects.length > 0 && !selectedSubject) loadTree(subjects[0].id); }, [subjects]);

  const loadTree = async (subjectId: number) => {
    setLoading(true); setSelectedSubject(subjectId);
    setTree(await knowledgeApi.getChapterTree(subjectId));
    setLoading(false);
  };

  return (
    <View style={st.container}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={st.tabs}>
        {subjects.map(s => (
          <TouchableOpacity key={s.id} style={[st.tab, selectedSubject === s.id && st.tabActive]} onPress={() => loadTree(s.id)} activeOpacity={0.7}>
            <Text style={[st.tabText, selectedSubject === s.id && st.tabActiveText]}>{s.icon} {s.name.length > 6 ? s.name.slice(0,6)+'...' : s.name}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
      {loading ? <ActivityIndicator color="#1E6FFF" style={{ marginTop: 30 }} /> : (
        <ScrollView style={st.tree} contentContainerStyle={{ paddingBottom: 100 }}>
          {tree.map(ch => <KnowledgeNode key={ch.id} chapter={ch} onSelectKP={async (id) => setSelectedKP(await knowledgeApi.getKnowledgePoint(id))} />)}
        </ScrollView>
      )}
      <Modal visible={!!selectedKP} animationType="slide" transparent>
        <View style={st.modalOverlay}>
          <View style={st.modal}>
            <TouchableOpacity onPress={() => setSelectedKP(null)} style={{ alignSelf: 'flex-end', padding: 4 }}>
              <Text style={{ color: '#FF3B30', fontSize: 16 }}>关闭</Text>
            </TouchableOpacity>
            {selectedKP && (
              <ScrollView style={{ maxHeight: 450 }}>
                <Text style={st.modalTitle}>{selectedKP.title}</Text>
                <Text style={st.modalMeta}>⭐{selectedKP.importance_star} · 难度{selectedKP.difficulty_level} · 考频{selectedKP.exam_frequency}次/5年</Text>
                {selectedKP.tags && <View style={st.tagRow}>{selectedKP.tags.map((t, i) => <View key={i} style={st.tag}><Text style={st.tagText}>{t}</Text></View>)}</View>}
                <Text style={st.modalContent}>{selectedKP.content}</Text>
                {selectedKP.mnemonic && (
                  <View style={st.mnemonic}>
                    <Text style={st.mnemonicTitle}>记忆口诀</Text>
                    <Text style={st.mnemonicText}>{selectedKP.mnemonic}</Text>
                  </View>
                )}
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const st = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F6FA' },
  tabs: { maxHeight: 48, paddingHorizontal: 12, paddingVertical: 8, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#E8E8ED' },
  tab: { paddingHorizontal: 14, paddingVertical: 8, marginRight: 8, borderRadius: 16, backgroundColor: '#F5F6FA' },
  tabActive: { backgroundColor: '#1E6FFF' },
  tabText: { color: '#888', fontSize: 13, fontWeight: '500' },
  tabActiveText: { color: '#fff', fontWeight: '700' },
  tree: { flex: 1, padding: 16 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modal: { backgroundColor: '#fff', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 24, maxHeight: '80%' },
  modalTitle: { fontSize: 18, fontWeight: '700', color: '#1A1A2E', marginBottom: 8 },
  modalMeta: { color: '#FF9500', fontSize: 13, marginBottom: 10 },
  tagRow: { flexDirection: 'row', gap: 8, marginBottom: 14 },
  tag: { backgroundColor: '#E8F0FE', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10 },
  tagText: { color: '#1E6FFF', fontSize: 12 },
  modalContent: { color: '#444', fontSize: 14, lineHeight: 24, marginBottom: 14 },
  mnemonic: { backgroundColor: '#FFF9E5', padding: 14, borderRadius: 10, borderLeftWidth: 3, borderLeftColor: '#FF9500' },
  mnemonicTitle: { color: '#FF9500', fontSize: 13, fontWeight: '700', marginBottom: 4 },
  mnemonicText: { color: '#555', fontSize: 14, lineHeight: 22 },
});
