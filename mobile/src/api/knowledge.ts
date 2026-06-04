import apiClient from './client';
import type { Subject, ChapterTree, KnowledgePoint } from '../types';

export const knowledgeApi = {
  async getSubjects() { const { data } = await apiClient.get<Subject[]>('/subjects'); return data; },
  async getChapterTree(subjectId: number) { const { data } = await apiClient.get<ChapterTree[]>(`/subjects/${subjectId}/tree`); return data; },
  async getKnowledgePoint(id: number) { const { data } = await apiClient.get<KnowledgePoint>(`/knowledge-points/${id}`); return data; },
};
