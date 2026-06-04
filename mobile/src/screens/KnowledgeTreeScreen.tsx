import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Modal, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { knowledgeApi } from '../api/knowledge';
import type { Subject, ChapterTree, KnowledgePoint, KnowledgePointBrief } from '../types';

const STAR_COLORS: Record<number, string> = { 5: '#ffd54f', 4: '#ef5350', 3: '#66bb6a', 2: '#aaa', 1: '#888' };

function KnowledgeNode({ chapter, depth = 0, onSelectKP }: { chapter: ChapterTree; depth?: number; onSelectKP: (id: number) => void }) {
  const [expanded, setExpanded] = useState(depth < 2);

  return (
    <View style={{ marginLeft: depth * 16 }}>
      <TouchableOpacity style={styles.chapterRow} onPress={() => setExpanded(!expanded)}>
        <Ionicons name={expanded ? 'chevron-down' : 'chevron-forward'} size={16} color="#888" />
        <Text style={styles.chapterName}>{chapter.name}</Text>
        <View style={[styles.weightBadge, { backgroundColor: chapter.exam_weight >= 5 ? '#3d1a1a' : '#16213e' }]}>
          <Text style={{ color: '#ffb74d', fontSize: 10 }}>权重{chapter.exam_weight}</Text>
        </View>
      </TouchableOpacity>
      {expanded && (
        <>
          {chapter.children?.map((child) => (
            <KnowledgeNode key={child.id} chapter={child} depth={depth + 1} onSelectKP={onSelectKP} />
          ))}
          {chapter.knowledge_points?.map((kp) => (
            <TouchableOpacity key={kp.id} style={styles.kpRow} onPress={() => onSelectKP(kp.id)}>
              <View style={[styles.star, { backgroundColor: STAR_COLORS[kp.importance_star] || '#888' }]}>
                <Text style={styles.starText}>⭐{kp.importance_star}</Text>
              </View>
              <Text style={styles.kpTitle} numberOfLines={1}>{kp.title}</Text>
              <Ionicons name="information-circle-outline" size={18} color="#4fc3f7" />
            </TouchableOpacity>
          ))}
        </>
      )}
    </View>
  );
}

export default function KnowledgeTreeScreen() {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [selectedSubject, setSelectedSubject] = useState<number | null>(null);
  const [tree, setTree] = useState<ChapterTree[]>([]);
  const [selectedKP, setSelectedKP] = useState<KnowledgePoint | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => { knowledgeApi.getSubjects().then(setSubjects); }, []);

  useEffect(() => {
    if (subjects.length > 0 && !selectedSubject) {
      loadTree(subjects[0].id);
    }
  }, [subjects]);

  const loadTree = async (subjectId: number) => {
    setLoading(true);
    setSelectedSubject(subjectId);
    const data = await knowledgeApi.getChapterTree(subjectId);
    setTree(data);
    setLoading(false);
  };

  const loadKP = async (kpId: number) => {
    const kp = await knowledgeApi.getKnowledgePoint(kpId);
    setSelectedKP(kp);
  };

  return (
    <View style={styles.container}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.subjectTabs}>
        {subjects.map((s) => (
          <TouchableOpacity key={s.id} style={[styles.tab, selectedSubject === s.id && styles.tabActive]} onPress={() => loadTree(s.id)}>
            <Text style={[styles.tabText, selectedSubject === s.id && styles.tabTextActive]}>{s.icon} {s.name.length > 8 ? s.name.slice(0,8)+'...' : s.name}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {loading ? <ActivityIndicator color="#4fc3f7" style={{ marginTop: 40 }} /> : (
        <ScrollView style={styles.treeContainer}>
          {tree.map((ch) => <KnowledgeNode key={ch.id} chapter={ch} onSelectKP={loadKP} />)}
        </ScrollView>
      )}

      <Modal visible={!!selectedKP} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <TouchableOpacity style={styles.closeBtn} onPress={() => setSelectedKP(null)}>
              <Text style={{ color: '#ef5350', fontSize: 16 }}>关闭</Text>
            </TouchableOpacity>
            {selectedKP && (
              <>
                <Text style={styles.kpDetailTitle}>{selectedKP.title}</Text>
                <View style={styles.kpMeta}>
                  <Text style={styles.kpMetaText}>⭐{selectedKP.importance_star} | 难度{selectedKP.difficulty_level} | 考频{selectedKP.exam_frequency}次/5年</Text>
                </View>
                {selectedKP.tags && (
                  <View style={styles.tagRow}>
                    {selectedKP.tags.map((t, i) => <View key={i} style={styles.tag}><Text style={styles.tagText}>{t}</Text></View>)}
                  </View>
                )}
                <Text style={styles.kpContent}>{selectedKP.content}</Text>
                {selectedKP.mnemonic && (
                  <View style={styles.mnemonicBox}>
                    <Text style={styles.mnemonicTitle}>🎵 记忆口诀</Text>
                    <Text style={styles.mnemonicText}>{selectedKP.mnemonic}</Text>
                  </View>
                )}
                {selectedKP.keywords && (
                  <Text style={styles.keywordText}>关键词：{selectedKP.keywords.join('、')}</Text>
                )}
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
  subjectTabs: { maxHeight: 50, paddingHorizontal: 10, paddingVertical: 8 },
  tab: { paddingHorizontal: 12, paddingVertical: 8, marginRight: 8, borderRadius: 16, backgroundColor: '#16213e' },
  tabActive: { backgroundColor: '#4fc3f7' },
  tabText: { color: '#aaa', fontSize: 12 },
  tabTextActive: { color: '#000', fontWeight: 'bold' },
  treeContainer: { flex: 1, padding: 16 },
  chapterRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, gap: 4 },
  chapterName: { color: '#ccc', fontSize: 14, fontWeight: '600', flex: 1 },
  weightBadge: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 8 },
  kpRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 6, paddingLeft: 24, gap: 8 },
  star: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
  starText: { fontSize: 10, color: '#000', fontWeight: 'bold' },
  kpTitle: { color: '#ddd', fontSize: 13, flex: 1 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.8)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: '#1a1a2e', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 24, maxHeight: '80%' },
  closeBtn: { alignSelf: 'flex-end', padding: 4 },
  kpDetailTitle: { color: '#fff', fontSize: 20, fontWeight: 'bold', marginBottom: 8 },
  kpMeta: { marginBottom: 8 },
  kpMetaText: { color: '#ffb74d', fontSize: 13 },
  tagRow: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  tag: { backgroundColor: '#16213e', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  tagText: { color: '#4fc3f7', fontSize: 12 },
  kpContent: { color: '#ccc', fontSize: 14, lineHeight: 22, marginBottom: 12 },
  mnemonicBox: { backgroundColor: '#2d1b2e', padding: 14, borderRadius: 10, marginBottom: 8 },
  mnemonicTitle: { color: '#ce93d8', fontSize: 14, fontWeight: 'bold', marginBottom: 4 },
  mnemonicText: { color: '#ddd', fontSize: 13, lineHeight: 20 },
  keywordText: { color: '#888', fontSize: 12, marginTop: 8 },
});
