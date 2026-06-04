import { create } from 'zustand';
import { examApi } from '../api/exam';
import type { Question, SubmitResult, DashboardStats } from '../types';

interface ExamState {
  questions: Question[]; currentIndex: number; total: number; sessionId: string;
  results: Map<number, SubmitResult>; stats: DashboardStats | null; loading: boolean;
  loadDailyExam: () => Promise<void>;
  submitAnswer: (questionId: number, answer: string, timeSpent?: number) => Promise<SubmitResult>;
  nextQuestion: () => void; prevQuestion: () => void; loadStats: () => Promise<void>;
}

export const useExamStore = create<ExamState>((set, get) => ({
  questions: [], currentIndex: 0, total: 0, sessionId: '', results: new Map(), stats: null, loading: false,

  loadDailyExam: async () => {
    set({ loading: true });
    const exam = await examApi.getDailyExam();
    set({ questions: exam.questions, total: exam.total, sessionId: exam.session_id, currentIndex: 0, results: new Map(), loading: false });
  },

  submitAnswer: async (questionId, answer, timeSpent) => {
    const sessionId = get().sessionId;
    const result = await examApi.submitAnswer(questionId, answer, sessionId, timeSpent);
    set((state) => { const newResults = new Map(state.results); newResults.set(questionId, result); return { results: newResults }; });
    return result;
  },

  nextQuestion: () => set((s) => ({ currentIndex: Math.min(s.currentIndex + 1, s.total - 1) })),
  prevQuestion: () => set((s) => ({ currentIndex: Math.max(s.currentIndex - 1, 0) })),
  loadStats: async () => { const stats = await examApi.getDashboard(); set({ stats }); },
}));
