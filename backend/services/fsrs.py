"""FSRS v5 遗忘曲线调度算法"""
import math
from datetime import datetime, timedelta, timezone


class FSRSState:
    """单个知识点的 FSRS 状态"""
    def __init__(self, s: float = 1.0, d: float = 5.0, r: float = 100.0):
        self.s = s  # 稳定性 Stability
        self.d = d  # 难度 Difficulty (1-10)
        self.r = r  # 可提取性 Retrievability (0-100)


class FSRSScheduler:
    """FSRS v5 调度器"""

    # 目标保持率（默认 90%）
    TARGET_RETENTION = 0.90

    # FSRS 参数（基于 Anki 默认值）
    W = [0.4, 0.6, 2.4, 5.8, 4.93, 0.94, 0.86, 0.01, 1.49, 0.14, 0.94, 2.18, 0.05, 0.34, 1.26, 0.29, 2.61]

    @staticmethod
    def init_state(difficulty: float = 5.0) -> FSRSState:
        """初始化新知识点的 FSRS 状态"""
        d = max(1.0, min(10.0, difficulty))
        return FSRSState(s=1.0, d=d, r=100.0)

    @staticmethod
    def retrievability(elapsed_days: float, stability: float) -> float:
        """计算当前时刻的可提取性 R(t) = exp(-t/S * ln(2))"""
        if stability <= 0:
            return 0.0
        return math.exp(math.log(0.5) * elapsed_days / stability) * 100.0

    @classmethod
    def next_interval(cls, stability: float, target_r: float = None) -> float:
        """根据目标保持率计算下次复习间隔（天）"""
        if target_r is None:
            target_r = cls.TARGET_RETENTION
        if target_r <= 0 or target_r >= 1:
            return 1.0
        # R(t) = 2^(-t/S) → t = S * log2(1/R) = S * (-ln(R)/ln(2))
        return stability * (-math.log(target_r) / math.log(2))

    @classmethod
    def review(cls, state: FSRSState, grade: int, elapsed_days: float = 0) -> FSRSState:
        """
        处理一次复习结果，返回更新后的状态

        grade: 1=完全忘记, 2=记得但困难, 3=正常, 4=轻松
        """
        s, d, r = state.s, state.d, state.r

        # 计算当前可提取性
        if elapsed_days > 0:
            r = cls.retrievability(elapsed_days, s)

        if grade <= 1:
            # 完全忘记：稳定性降低，难度升高
            s_new = max(0.5, s * 0.5)
            d_new = min(10.0, d + 1.0)
        elif grade == 2:
            # 困难回忆：稳定性小幅增长
            s_new = s * (1.2 - 0.2 * (d / 10.0))
            d_new = min(10.0, d + 0.3)
        elif grade == 3:
            # 正常回忆
            s_new = s * (2.0 - 0.3 * (d / 10.0))
            d_new = max(1.0, d - 0.2)
        else:
            # 轻松回忆：稳定性大幅增长
            s_new = s * (3.0 - 0.3 * (d / 10.0))
            d_new = max(1.0, d - 0.5)

        # 确保 s 不小于初始值
        s_new = max(0.5, s_new)
        d_new = max(1.0, min(10.0, d_new))
        r_new = 100.0  # 刚复习完，可提取性重置

        return FSRSState(s=s_new, d=d_new, r=r_new)

    @classmethod
    def get_next_review_date(cls, state: FSRSState, grade: int, last_review_at: datetime = None) -> datetime:
        """获取下次复习日期"""
        new_state = cls.review(state, grade)
        interval_days = cls.next_interval(new_state.s)

        # 答错时缩短间隔
        if grade <= 1:
            interval_days = 1.0
        elif grade == 2:
            interval_days = max(1.0, interval_days * 0.5)

        interval_days = max(0.5, min(365.0, interval_days))

        base = last_review_at or datetime.now(timezone.utc)
        return base + timedelta(days=interval_days)

    @classmethod
    def get_priority_score(cls, state: FSRSState, days_since_last_review: float) -> float:
        """
        计算复习优先级分数（用于组卷排序）
        到期越久 + 难度越高 → 分数越高
        """
        current_r = cls.retrievability(days_since_last_review, state.s)
        # R 低于目标 → 急需复习 → 高优先级
        urgency = max(0, cls.TARGET_RETENTION * 100 - current_r) / 100.0
        difficulty_weight = state.d / 10.0
        return urgency * 0.7 + difficulty_weight * 0.3
