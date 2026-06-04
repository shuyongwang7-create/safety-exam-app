export interface Subject {
  id: number; name: string; sort_order: number; icon?: string; description?: string;
}

export interface ChapterTree {
  id: number; name: string; exam_weight: number;
  children: ChapterTree[]; knowledge_points: KnowledgePointBrief[];
}

export interface KnowledgePointBrief {
  id: number; title: string; importance_star: number; difficulty_level: number;
}

export interface KnowledgePoint extends KnowledgePointBrief {
  chapter_id: number; content?: string; exam_frequency: number;
  tags?: string[]; mnemonic?: string; keywords?: string[]; related_point_ids?: number[];
}

export interface Question {
  id: number; knowledge_point_id: number;
  question_type: 'single_choice' | 'multi_choice' | 'fill_blank' | 'short_answer' | 'case_analysis';
  question_text: string; options?: string[]; difficulty: number; source: string;
}

export interface SubmitResult {
  is_correct: boolean; correct_answer: string; analysis?: string; error_type?: string;
}

export interface DashboardStats {
  total_questions: number; correct_count: number; correct_rate: number;
  today_count: number; streak_days: number;
}

export interface DailyExam { questions: Question[]; total: number; session_id: string; }

export interface SubjectMastery {
  subject_id: number; subject_name: string; icon?: string;
  total_questions: number; correct_rate: number;
}

export interface DailyTrend {
  date: string; total: number; correct_rate: number;
}

export interface WeakChapter {
  chapter_id: number; chapter_name: string; subject_name: string; wrong_count: number;
}

export interface MemoryOverview {
  due_today: number; mastered: number; total_tracked: number;
}

export interface EnhancedDashboard extends DashboardStats {
  subject_mastery: SubjectMastery[];
  daily_trend: DailyTrend[];
  weak_chapters: WeakChapter[];
  memory: MemoryOverview;
}

export interface TokenResponse {
  access_token: string; token_type: string; user_id: number; nickname: string;
}
