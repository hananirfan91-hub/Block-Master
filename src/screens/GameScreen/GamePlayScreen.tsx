import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Crown,
  Flame,
  Lightbulb,
  Pause,
  RotateCcw,
  Target,
  Undo2,
} from 'lucide-react';
import { PiecePreview } from '../../components/BlockPiece/PiecePreview';
import {
  ClearingEffectState,
  DragPreviewState,
  GameBoard,
  PlacementBurstState,
  ScorePopup,
  SmashBurstState,
} from '../../components/Board/GameBoard';
import { ConfirmModal } from '../../components/Modals/ConfirmModal';
import { GameOverModal } from '../../components/Modals/GameOverModal';
import { LevelCompleteModal } from '../../components/Modals/LevelCompleteModal';
import { PauseModal } from '../../components/Modals/PauseModal';
import {
  BOARD_SIZE,
  canAnyPieceFit,
  canPlacePiece,
  clearCompletedLines,
  findCompletedLines,
  findCompletedLinesWithPiece,
  findNearestSnapCell,
  placePieceOnBoard,
} from '../../game/board/boardLogic';
import { computeBestHint } from '../../game/hints/hintEngine';
import {
  generateDailyChallenge,
  isDailyObjectiveComplete,
} from '../../game/levels/dailyChallenge';
import {
  calculateLevelStars,
  generateCampaignLevel,
  isObjectiveCompleted,
} from '../../game/levels/levelGenerator';
import { generateBalancedTray } from '../../game/pieces/blockShapes';
import {
  calculateClassicRunCoins,
  calculateClassicRunXp,
} from '../../game/rewards/rewardsSystem';
import { calculateMoveScore } from '../../game/scoring/scoringEngine';
import {
  ActiveGameState,
  BlockColorId,
  HintRecommendation,
  PersistedSaveData,
} from '../../types/game';
import { soundEngine } from '../../utils/audio';
import { hapticsManager } from '../../utils/haptics';
import { t } from '../../utils/i18n';

interface DragSession {
  pieceIndex: number;
  pointerId: number;
  pointerType: string;
  cellSize: number;
  gap: number;
}

interface ActiveDragMutable {
  pieceIndex: number;
  pointerId: number;
  pointerType: string;
  startX: number;
  startY: number;
  touchOffsetY: number;
  halfW: number;
  halfH: number;
  hasMoved: boolean;
  captureTarget: HTMLElement | null;
}

type SnapTarget = { row: number; col: number; isValid: boolean } | null;

const noopSetDragTarget: React.Dispatch<React.SetStateAction<SnapTarget>> = () => {};

interface BoardStageProps {
  boardRef: React.RefObject<HTMLDivElement | null>;
  board: ActiveGameState['board'];
  tray: ActiveGameState['tray'];
  dragPieceIndex: number | null;
  setDragTargetRef: React.MutableRefObject<React.Dispatch<React.SetStateAction<SnapTarget>>>;
  blockThemeId: string;
  bgThemeId: string;
  clearingEffect: ClearingEffectState | null;
  smashBurst: SmashBurstState | null;
  placementBurst: PlacementBurstState | null;
  activeHint: HintRecommendation | null;
  scorePopup: ScorePopup | null;
  onBoardCellClick: (row: number, col: number) => void;
}

const EMPTY_LINES: number[] = [];

const BoardStage: React.FC<BoardStageProps> = React.memo(({
  boardRef,
  board,
  tray,
  dragPieceIndex,
  setDragTargetRef,
  blockThemeId,
  bgThemeId,
  clearingEffect,
  smashBurst,
  placementBurst,
  activeHint,
  scorePopup,
  onBoardCellClick,
}) => {
  const [dragTarget, setDragTarget] = useState<SnapTarget>(null);
  setDragTargetRef.current = setDragTarget;

  useEffect(() => {
    if (dragPieceIndex === null) {
      setDragTarget(null);
    }
  }, [dragPieceIndex]);

  const dragPreview = useMemo<DragPreviewState | null>(() => {
    if (dragPieceIndex === null || !dragTarget) return null;
    const piece = tray[dragPieceIndex];
    if (!piece || piece.used) return null;

    const { row, col, isValid } = dragTarget;
    let wouldClearRows = EMPTY_LINES;
    let wouldClearCols = EMPTY_LINES;

    if (isValid) {
      const lines = findCompletedLinesWithPiece(board, piece.shape, row, col);
      wouldClearRows = lines.rows.length > 0 ? lines.rows : EMPTY_LINES;
      wouldClearCols = lines.cols.length > 0 ? lines.cols : EMPTY_LINES;
    }

    return {
      shape: piece.shape,
      color: piece.color,
      row,
      col,
      isValid,
      wouldClearRows,
      wouldClearCols,
    };
  }, [dragPieceIndex, dragTarget, board, tray]);

  const hintPiece =
    activeHint !== null ? tray[activeHint.pieceIndex] ?? null : null;

  return (
    <GameBoard
      boardRef={boardRef}
      board={board}
      blockThemeId={blockThemeId}
      bgThemeId={bgThemeId}
      dragPreview={dragPreview}
      clearingEffect={clearingEffect}
      smashBurst={smashBurst}
      placementBurst={placementBurst}
      activeHint={activeHint}
      hintShape={hintPiece?.shape ?? null}
      hintColor={hintPiece?.color ?? null}
      scorePopup={scorePopup}
      onBoardCellClick={onBoardCellClick}
    />
  );
});

interface GamePlayScreenProps {
  session: ActiveGameState;
  save: PersistedSaveData;
  isPaused: boolean;
  onSetPaused: (paused: boolean) => void;
  onUpdateSession: (next: ActiveGameState | null) => void;
  onRecordRunCompletion: (payload: {
    mode: ActiveGameState['mode'];
    score: number;
    linesCleared: number;
    combosAchieved: number;
    highestComboLines: number;
    bestStreak: number;
    playtimeSeconds: number;
    coinsEarned: number;
    xpEarned: number;
    levelId?: number;
    stars?: number;
    dailyDateKey?: string;
    won: boolean;
  }) => void;
  onRestartSession: () => void;
  onNextLevel: (nextLevelId: number) => void;
  onExitToHome: () => void;
  onToggleSound: () => void;
}

export const GamePlayScreen: React.FC<GamePlayScreenProps> = ({
  session,
  save,
  isPaused,
  onSetPaused,
  onUpdateSession,
  onRecordRunCompletion,
  onRestartSession,
  onNextLevel,
  onExitToHome,
  onToggleSound,
}) => {
  const lang = save.settings.language;
  const boardRef = useRef<HTMLDivElement | null>(null);
  const boardRectRef = useRef<DOMRect | null>(null);
  const dragMetricsRef = useRef<{ gap: number; cellH: number; cellSize: number }>({
    gap: 3,
    cellH: 44,
    cellSize: 36,
  });
  const dragOverlayRef = useRef<HTMLDivElement | null>(null);
  const activeDragRef = useRef<ActiveDragMutable | null>(null);
  const lastSnapRef = useRef<SnapTarget>(null);
  const setDragTargetRef = useRef<React.Dispatch<React.SetStateAction<SnapTarget>>>(
    noopSetDragTarget
  );
  const clearTimerRef = useRef<number | null>(null);
  const smashBurstTimerRef = useRef<number | null>(null);
  const placementBurstTimerRef = useRef<number | null>(null);
  const scorePopupTimerRef = useRef<number | null>(null);
  const statusBannerTimerRef = useRef<number | null>(null);
  const effectSeqRef = useRef<number>(1);
  const lastPraiseRef = useRef<string>('');
  const cleanupDragListenersRef = useRef<(() => void) | null>(null);
  const announcedNewBestRef = useRef<boolean>(false);
  const maxComboLinesRef = useRef<number>(0);
  const maxStreakRef = useRef<number>(session.streak);

  const boardStateRef = useRef(session.board);
  boardStateRef.current = session.board;
  const trayRef = useRef(session.tray);
  trayRef.current = session.tray;

  const [drag, setDrag] = useState<DragSession | null>(null);
  const [selectedPieceIdx, setSelectedPieceIdx] = useState<number | null>(null);
  const selectedPieceIdxRef = useRef<number | null>(selectedPieceIdx);
  selectedPieceIdxRef.current = selectedPieceIdx;
  const [clearingEffect, setClearingEffect] = useState<ClearingEffectState | null>(null);
  const [smashBurst, setSmashBurst] = useState<SmashBurstState | null>(null);
  const [placementBurst, setPlacementBurst] = useState<PlacementBurstState | null>(null);
  const [scorePopup, setScorePopup] = useState<ScorePopup | null>(null);
  const [activeHint, setActiveHint] = useState<HintRecommendation | null>(null);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);

  const [gameOverState, setGameOverState] = useState<{
    open: boolean;
    coinsEarned: number;
    isNewRecord: boolean;
    reasonText?: string;
  }>({ open: false, coinsEarned: 0, isNewRecord: false });

  const [victoryState, setVictoryState] = useState<{
    open: boolean;
    stars: number;
    coinsEarned: number;
    xpEarned: number;
  }>({ open: false, stars: 3, coinsEarned: 0, xpEarned: 0 });

  const [confirmAbandonOpen, setConfirmAbandonOpen] = useState(false);

  const campaignConfig = useMemo(
    () =>
      session.mode === 'campaign' && session.levelId
        ? generateCampaignLevel(session.levelId)
        : null,
    [session.mode, session.levelId]
  );

  const dailyConfig = useMemo(
    () =>
      session.mode === 'daily'
        ? generateDailyChallenge(session.dailyDateKey)
        : null,
    [session.mode, session.dailyDateKey]
  );

  const cancelActiveDrag = useCallback(() => {
    const prevDrag = activeDragRef.current;
    if (prevDrag?.captureTarget) {
      try {
        if (prevDrag.captureTarget.hasPointerCapture(prevDrag.pointerId)) {
          prevDrag.captureTarget.releasePointerCapture(prevDrag.pointerId);
        }
      } catch {
        // Ignore if pointer already released
      }
    }
    cleanupDragListenersRef.current?.();
    cleanupDragListenersRef.current = null;
    activeDragRef.current = null;
    const overlay = dragOverlayRef.current;
    if (overlay) {
      overlay.style.opacity = '0';
      overlay.style.transform = 'translate3d(-9999px, -9999px, 0)';
    }
    setDrag(null);
    if (lastSnapRef.current !== null) {
      lastSnapRef.current = null;
      setDragTargetRef.current(null);
    }
  }, []);

  // Reset transient UI state when switching level/mode/restarting
  useEffect(() => {
    cancelActiveDrag();
    if (clearTimerRef.current !== null) {
      window.clearTimeout(clearTimerRef.current);
      clearTimerRef.current = null;
    }
    if (smashBurstTimerRef.current !== null) {
      window.clearTimeout(smashBurstTimerRef.current);
      smashBurstTimerRef.current = null;
    }
    if (placementBurstTimerRef.current !== null) {
      window.clearTimeout(placementBurstTimerRef.current);
      placementBurstTimerRef.current = null;
    }
    if (scorePopupTimerRef.current !== null) {
      window.clearTimeout(scorePopupTimerRef.current);
      scorePopupTimerRef.current = null;
    }
    setSelectedPieceIdx(null);
    setClearingEffect(null);
    setSmashBurst(null);
    setPlacementBurst(null);
    setScorePopup(null);
    setActiveHint(null);
    setStatusBanner(null);
    maxComboLinesRef.current = 0;
    maxStreakRef.current = session.streak;
    announcedNewBestRef.current =
      session.mode === 'classic' &&
      typeof session.startingBestScore === 'number' &&
      session.startingBestScore > 0 &&
      session.score > session.startingBestScore;
    setGameOverState({ open: false, coinsEarned: 0, isNewRecord: false });
    setVictoryState({ open: false, stars: 3, coinsEarned: 0, xpEarned: 0 });
  }, [session.startedAt, session.levelId, session.mode, cancelActiveDrag]);

  // Cancel any active drag if paused or a modal opens, and cleanup on unmount
  useEffect(() => {
    if (isPaused || gameOverState.open || victoryState.open) {
      cancelActiveDrag();
    }
  }, [isPaused, gameOverState.open, victoryState.open, cancelActiveDrag]);

  useEffect(() => {
    return () => {
      cancelActiveDrag();
      if (clearTimerRef.current !== null) {
        window.clearTimeout(clearTimerRef.current);
        clearTimerRef.current = null;
      }
      if (smashBurstTimerRef.current !== null) {
        window.clearTimeout(smashBurstTimerRef.current);
        smashBurstTimerRef.current = null;
      }
      if (placementBurstTimerRef.current !== null) {
        window.clearTimeout(placementBurstTimerRef.current);
        placementBurstTimerRef.current = null;
      }
      if (scorePopupTimerRef.current !== null) {
        window.clearTimeout(scorePopupTimerRef.current);
        scorePopupTimerRef.current = null;
      }
      if (statusBannerTimerRef.current !== null) {
        window.clearTimeout(statusBannerTimerRef.current);
        statusBannerTimerRef.current = null;
      }
    };
  }, [cancelActiveDrag]);

  const measureBoardMetrics = useCallback(() => {
    const el = boardRef.current;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    boardRectRef.current = rect;
    const isSm = window.innerWidth >= 640;
    const gap = isSm ? 4 : 3;
    const cellH = rect.height / BOARD_SIZE;
    const cellSize = Math.max(
      24,
      Math.round(((rect.width - gap * (BOARD_SIZE - 1)) / BOARD_SIZE) * 10) / 10
    );
    dragMetricsRef.current = { gap, cellH, cellSize };
    return rect;
  }, []);

  // Pre-measure board geometry on mount and resize so pointerdown never forces a layout reflow
  useEffect(() => {
    measureBoardMetrics();
    const el = boardRef.current;
    let ro: ResizeObserver | null = null;
    if (el && typeof ResizeObserver === 'function') {
      ro = new ResizeObserver(() => {
        measureBoardMetrics();
      });
      ro.observe(el);
    }
    const onResize = () => {
      measureBoardMetrics();
    };
    window.addEventListener('resize', onResize, { passive: true });
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', onResize);
    };
  }, [measureBoardMetrics, session.startedAt, session.levelId, session.mode]);

  const showBanner = useCallback((msg: string) => {
    if (statusBannerTimerRef.current !== null) {
      window.clearTimeout(statusBannerTimerRef.current);
    }
    setStatusBanner(msg);
    statusBannerTimerRef.current = window.setTimeout(() => {
      statusBannerTimerRef.current = null;
      setStatusBanner((prev) => (prev === msg ? null : prev));
    }, 2200);
  }, []);

  // Smart grid snap: resolves nearest valid cell (radius 1) or invalid preview cell without layout reflows
  const getSnappedCellFromPointer = useCallback(
    (
      pieceIndex: number,
      clientX: number,
      clientY: number,
      touchOffsetY: number
    ): SnapTarget => {
      const rect = boardRectRef.current ?? boardRef.current?.getBoundingClientRect() ?? null;
      const piece = trayRef.current[pieceIndex];
      if (!rect || !piece || piece.used) return null;

      const cellW = rect.width / BOARD_SIZE;
      const cellH = rect.height / BOARD_SIZE;

      const targetCenterX = clientX;
      const targetCenterY = clientY + touchOffsetY;

      const shapeRows = piece.shape.matrix.length;
      const shapeCols = piece.shape.matrix[0].length;

      const margin = cellW * 1.35;
      if (
        targetCenterX < rect.left - margin ||
        targetCenterX > rect.right + margin ||
        targetCenterY < rect.top - margin ||
        targetCenterY > rect.bottom + margin
      ) {
        return null;
      }

      const rawCol = (targetCenterX - rect.left) / cellW - shapeCols / 2;
      const rawRow = (targetCenterY - rect.top) / cellH - shapeRows / 2;

      return findNearestSnapCell(boardStateRef.current, piece.shape, rawRow, rawCol);
    },
    []
  );

  // Pre-compute board snap cell without layout reflows during drag

  const executeMove = useCallback(
    (pieceIndex: number, row: number, col: number) => {
      if (gameOverState.open || victoryState.open) return false;
      const piece = session.tray[pieceIndex];
      if (!piece || piece.used) return false;
      if (!canPlacePiece(session.board, piece.shape, row, col)) {
        soundEngine.playInvalid();
        hapticsManager.error();
        return false;
      }

      setActiveHint(null);
      setSelectedPieceIdx(null);

      // Save immutable snapshot for Undo before applying move (no 64-object clone needed)
      const undoSnapshot = {
        board: session.board,
        tray: session.tray.map((p) => ({ ...p })),
        score: session.score,
        linesCleared: session.linesCleared,
        combosAchieved: session.combosAchieved,
        streak: session.streak,
        movesUsed: session.movesUsed,
        prefilledRemaining: 0,
      };

      const placedBoard = placePieceOnBoard(
        session.board,
        piece.shape,
        row,
        col,
        piece.color
      );
      const { rows, cols, totalLines } = findCompletedLines(placedBoard);
      const { nextBoard } =
        totalLines > 0
          ? clearCompletedLines(placedBoard, rows, cols)
          : { nextBoard: placedBoard };

      const scoreRes = calculateMoveScore(
        piece.shape.cellCount,
        totalLines,
        session.streak
      );
      const nextScore = session.score + scoreRes.totalPoints;
      const nextLines = session.linesCleared + totalLines;
      const nextCombos = session.combosAchieved + (totalLines >= 2 ? 1 : 0);
      const nextMoves = session.movesUsed + 1;

      if (totalLines > maxComboLinesRef.current) {
        maxComboLinesRef.current = totalLines;
      }
      if (scoreRes.nextStreak > maxStreakRef.current) {
        maxStreakRef.current = scoreRes.nextStreak;
      }

      // Trigger subtle placement spark burst on every valid drop
      const placedCells: Array<{ r: number; c: number }> = [];
      for (let dr = 0; dr < piece.shape.matrix.length; dr++) {
        for (let dc = 0; dc < piece.shape.matrix[0].length; dc++) {
          if (piece.shape.matrix[dr][dc] === 1) {
            placedCells.push({ r: row + dr, c: col + dc });
          }
        }
      }
      const burstId = ++effectSeqRef.current;
      if (placementBurstTimerRef.current !== null) {
        window.clearTimeout(placementBurstTimerRef.current);
      }
      setPlacementBurst({
        id: burstId,
        cells: placedCells,
        color: piece.color,
      });
      placementBurstTimerRef.current = window.setTimeout(() => {
        placementBurstTimerRef.current = null;
        setPlacementBurst(null);
      }, 240);

      if (totalLines > 0) {
        if (clearTimerRef.current !== null) {
          window.clearTimeout(clearTimerRef.current);
        }
        const cellColors: Record<number, BlockColorId> = {};
        for (const r of rows) {
          for (let c = 0; c < BOARD_SIZE; c++) {
            const cColor = placedBoard[r][c].color;
            if (cColor) cellColors[r * BOARD_SIZE + c] = cColor;
          }
        }
        for (const c of cols) {
          for (let r = 0; r < BOARD_SIZE; r++) {
            const cColor = placedBoard[r][c].color;
            if (cColor) cellColors[r * BOARD_SIZE + c] = cColor;
          }
        }
        const effectId = ++effectSeqRef.current;
        setClearingEffect({
          id: effectId,
          rows,
          cols,
          cellColors,
        });
        clearTimerRef.current = window.setTimeout(() => {
          clearTimerRef.current = null;
          setClearingEffect(null);
        }, 195);

        if (smashBurstTimerRef.current !== null) {
          window.clearTimeout(smashBurstTimerRef.current);
        }
        setSmashBurst({
          id: effectId,
          rows,
          cols,
          streak: scoreRes.nextStreak,
        });
        smashBurstTimerRef.current = window.setTimeout(() => {
          smashBurstTimerRef.current = null;
          setSmashBurst(null);
        }, 460);

        soundEngine.playClear(totalLines, scoreRes.nextStreak);
        hapticsManager.medium();

        const isBoardAllClear = nextBoard.every((boardRow) =>
          boardRow.every((boardCell) => !boardCell.filled)
        );
        const comboLevel = Math.max(
          scoreRes.nextStreak >= 2 ? scoreRes.nextStreak : 0,
          totalLines >= 2 ? totalLines : 0
        );
        const singleLinePraises = [
          'Good!',
          'Well Done!',
          'Great!',
          'Superb!',
          'Excellent!',
          'Amazing!',
        ] as const;
        const pickRandomPraise = (): string => {
          const choices = singleLinePraises.filter((w) => w !== lastPraiseRef.current);
          const chosen = choices[Math.floor(Math.random() * choices.length)] ?? 'Great!';
          lastPraiseRef.current = chosen;
          return chosen;
        };
        const praise =
          isBoardAllClear || totalLines >= 5 || scoreRes.nextStreak >= 6
            ? 'Perfect!'
            : totalLines === 4 || scoreRes.nextStreak === 5
            ? 'Amazing!'
            : totalLines === 3 || scoreRes.nextStreak === 4
            ? 'Excellent!'
            : totalLines === 2 || scoreRes.nextStreak === 3
            ? 'Superb!'
            : pickRandomPraise();
        lastPraiseRef.current = praise;
        soundEngine.speakPraise(praise);

        // Anchor praise & score right at the smashed row/column location
        const cellPct = 100 / BOARD_SIZE;
        const pieceCenterR = row + piece.shape.matrix.length * 0.5;
        const pieceCenterC = col + piece.shape.matrix[0].length * 0.5;
        const rawXPct =
          cols.length > 0
            ? (cols.reduce((acc, c) => acc + (c + 0.5), 0) / cols.length) * cellPct
            : pieceCenterC * cellPct;
        const rawYPct =
          rows.length > 0
            ? (rows.reduce((acc, r) => acc + (r + 0.5), 0) / rows.length) * cellPct
            : pieceCenterR * cellPct;
        const anchorXPct = Math.max(26, Math.min(74, rawXPct));
        const anchorYPct = Math.max(22, Math.min(78, rawYPct));

        const isHighCombo = comboLevel >= 2 || isBoardAllClear;
        const sub =
          isBoardAllClear
            ? comboLevel >= 2
              ? `ALL CLEAR · COMBO ${comboLevel}`
              : 'ALL CLEAR!'
            : comboLevel >= 2
            ? `COMBO ${comboLevel}`
            : undefined;

        if (scorePopupTimerRef.current !== null) {
          window.clearTimeout(scorePopupTimerRef.current);
        }
        setScorePopup({
          id: effectId,
          text: `+${scoreRes.totalPoints}`,
          subtext: sub,
          praise,
          comboLevel: comboLevel > 0 ? comboLevel : undefined,
          highCombo: isHighCombo,
          anchorXPct,
          anchorYPct,
        });
        scorePopupTimerRef.current = window.setTimeout(() => {
          scorePopupTimerRef.current = null;
          setScorePopup(null);
        }, 1380);
      } else {
        soundEngine.playPlace();
        hapticsManager.light();
      }

      // Dynamically announce when player beats their previous Classic Best Score live
      if (
        session.mode === 'classic' &&
        !announcedNewBestRef.current &&
        (session.startingBestScore ?? 0) > 0 &&
        nextScore > (session.startingBestScore ?? 0)
      ) {
        announcedNewBestRef.current = true;
        showBanner('New Best Score!');
      }

      let nextTray = session.tray.map((p, idx) =>
        idx === pieceIndex ? { ...p, used: true } : p
      );
      let nextRngState = session.rngState;

      if (nextTray.every((p) => p.used)) {
        const allowedTiers: Array<'basic' | 'standard' | 'advanced'> =
          session.mode === 'campaign' && session.levelId
            ? session.levelId <= 10
              ? ['basic']
              : session.levelId <= 25
              ? ['basic', 'standard']
              : ['basic', 'standard', 'advanced']
            : ['basic', 'standard', 'advanced'];

        const dealt = generateBalancedTray(nextBoard, nextRngState, {
          allowedTiers,
          moveIndex: nextMoves,
        });
        nextTray = dealt.tray;
        nextRngState = dealt.nextRngState;
      }

      const nextSession: ActiveGameState = {
        ...session,
        board: nextBoard,
        tray: nextTray,
        score: nextScore,
        linesCleared: nextLines,
        combosAchieved: nextCombos,
        streak: scoreRes.nextStreak,
        movesUsed: nextMoves,
        undoSnapshot,
        rngState: nextRngState,
      };

      const elapsedSeconds = Math.max(
        1,
        Math.round((Date.now() - session.startedAt) / 1000)
      );

      // 1. Check Campaign Victory
      if (
        campaignConfig &&
        isObjectiveCompleted(
          campaignConfig.objective,
          nextScore,
          nextLines,
          nextCombos
        )
      ) {
        const stars = calculateLevelStars(campaignConfig, nextScore, nextMoves);
        soundEngine.playWin();
        hapticsManager.success();
        onUpdateSession(nextSession);
        onRecordRunCompletion({
          mode: 'campaign',
          score: nextScore,
          linesCleared: nextLines,
          combosAchieved: nextCombos,
          highestComboLines: maxComboLinesRef.current,
          bestStreak: maxStreakRef.current,
          playtimeSeconds: elapsedSeconds,
          coinsEarned: campaignConfig.rewardCoins,
          xpEarned: campaignConfig.rewardXp,
          levelId: campaignConfig.levelId,
          stars,
          won: true,
        });
        setVictoryState({
          open: true,
          stars,
          coinsEarned: campaignConfig.rewardCoins,
          xpEarned: campaignConfig.rewardXp,
        });
        return true;
      }

      // 2. Check Daily Challenge Victory
      if (
        dailyConfig &&
        isDailyObjectiveComplete(dailyConfig, nextScore, nextLines)
      ) {
        const alreadyClaimed = Boolean(
          save.dailyCompletedDates[dailyConfig.dateKey]
        );
        const coins = alreadyClaimed ? 40 : dailyConfig.rewardCoins;
        const xp = alreadyClaimed ? 60 : dailyConfig.rewardXp;
        soundEngine.playWin();
        hapticsManager.success();
        onUpdateSession(nextSession);
        onRecordRunCompletion({
          mode: 'daily',
          score: nextScore,
          linesCleared: nextLines,
          combosAchieved: nextCombos,
          highestComboLines: maxComboLinesRef.current,
          bestStreak: maxStreakRef.current,
          playtimeSeconds: elapsedSeconds,
          coinsEarned: coins,
          xpEarned: xp,
          dailyDateKey: dailyConfig.dateKey,
          stars: 3,
          won: true,
        });
        setVictoryState({
          open: true,
          stars: 3,
          coinsEarned: coins,
          xpEarned: xp,
        });
        return true;
      }

      // 3. Check Move Limit Exhausted (Campaign)
      const outOfMoves =
        campaignConfig?.moveLimit !== null &&
        campaignConfig?.moveLimit !== undefined &&
        nextMoves >= campaignConfig.moveLimit;

      // 4. Check No Valid Moves Left
      const noMovesLeft = !canAnyPieceFit(nextBoard, nextTray);

      if (outOfMoves || noMovesLeft) {
        soundEngine.playGameOver();
        hapticsManager.error();
        const isClassic = session.mode === 'classic';
        const baselineBest =
          session.startingBestScore ?? save.stats.classicBestScore;
        const isNewRecord = isClassic && nextScore > baselineBest;
        const coinsEarned = isClassic
          ? calculateClassicRunCoins(nextScore, nextLines)
          : 5;
        const xpEarned = calculateClassicRunXp(nextScore, nextLines);

        onUpdateSession(nextSession);
        onRecordRunCompletion({
          mode: session.mode,
          score: nextScore,
          linesCleared: nextLines,
          combosAchieved: nextCombos,
          highestComboLines: maxComboLinesRef.current,
          bestStreak: maxStreakRef.current,
          playtimeSeconds: elapsedSeconds,
          coinsEarned,
          xpEarned,
          levelId: session.levelId,
          dailyDateKey: session.dailyDateKey,
          won: false,
        });
        setGameOverState({
          open: true,
          coinsEarned,
          isNewRecord,
          reasonText: outOfMoves
            ? 'Move limit reached!'
            : 'No more valid placements available.',
        });
        return true;
      }

      onUpdateSession(nextSession);
      return true;
    },
    [
      session,
      campaignConfig,
      dailyConfig,
      gameOverState.open,
      victoryState.open,
      save.dailyCompletedDates,
      save.stats.classicBestScore,
      showBanner,
      onUpdateSession,
      onRecordRunCompletion,
    ]
  );

  const executeMoveRef = useRef(executeMove);
  executeMoveRef.current = executeMove;

  const applyOverlayTransform = useCallback(
    (
      clientX: number,
      clientY: number,
      touchOffsetY: number,
      halfW: number,
      halfH: number
    ) => {
      const overlay = dragOverlayRef.current;
      if (!overlay) return;
      const xPos = clientX - halfW;
      const yPos = clientY + touchOffsetY - halfH;
      overlay.style.transform = `translate3d(${xPos}px, ${yPos}px, 0) scale3d(1.03, 1.03, 1)`;
    },
    []
  );

  // Attach drag listeners synchronously inside pointerdown for zero startup lag
  const startPieceDrag = useCallback(
    (idx: number, e: React.PointerEvent<HTMLDivElement>) => {
      const piece = trayRef.current[idx];
      if (!piece || piece.used || isPaused || gameOverState.open || victoryState.open) {
        return;
      }
      if (e.pointerType === 'mouse' && e.button !== 0) {
        return;
      }

      e.preventDefault();
      cancelActiveDrag();

      const captureEl = e.currentTarget;
      try {
        captureEl.setPointerCapture(e.pointerId);
      } catch {
        // Ignore on platforms where pointer capture throws
      }

      if (!boardRectRef.current) {
        measureBoardMetrics();
      }
      const { gap, cellH, cellSize } = dragMetricsRef.current;
      const touchOffsetY = e.pointerType === 'touch' ? -cellH * 1.65 : 0;
      const shapeRows = piece.shape.matrix.length;
      const shapeCols = piece.shape.matrix[0].length;
      const halfW = (shapeCols * cellSize + Math.max(0, shapeCols - 1) * gap) * 0.5;
      const halfH = (shapeRows * cellSize + Math.max(0, shapeRows - 1) * gap) * 0.5;

      const active: ActiveDragMutable = {
        pieceIndex: idx,
        pointerId: e.pointerId,
        pointerType: e.pointerType,
        startX: e.clientX,
        startY: e.clientY,
        touchOffsetY,
        halfW,
        halfH,
        hasMoved: false,
        captureTarget: captureEl,
      };
      activeDragRef.current = active;

      const overlay = dragOverlayRef.current;
      if (overlay) {
        overlay.style.opacity = '1';
      }
      applyOverlayTransform(e.clientX, e.clientY, touchOffsetY, halfW, halfH);

      const syncSnapTarget = (clientX: number, clientY: number, currentDrag: ActiveDragMutable) => {
        const snapped = getSnappedCellFromPointer(
          currentDrag.pieceIndex,
          clientX,
          clientY,
          currentDrag.touchOffsetY
        );
        const prev = lastSnapRef.current;
        if (!prev && !snapped) return;
        if (
          prev &&
          snapped &&
          prev.row === snapped.row &&
          prev.col === snapped.col &&
          prev.isValid === snapped.isValid
        ) {
          return;
        }
        lastSnapRef.current = snapped;
        setDragTargetRef.current(snapped);
      };

      const handleMove = (ev: PointerEvent) => {
        const currentDrag = activeDragRef.current;
        if (!currentDrag || ev.pointerId !== currentDrag.pointerId) return;
        ev.preventDefault();

        applyOverlayTransform(
          ev.clientX,
          ev.clientY,
          currentDrag.touchOffsetY,
          currentDrag.halfW,
          currentDrag.halfH
        );

        if (!currentDrag.hasMoved) {
          const dx = ev.clientX - currentDrag.startX;
          const dy = ev.clientY - currentDrag.startY;
          if (dx * dx + dy * dy >= 1) {
            currentDrag.hasMoved = true;
          }
        }

        if (currentDrag.hasMoved) {
          syncSnapTarget(ev.clientX, ev.clientY, currentDrag);
        }
      };

      const handleResize = () => {
        const nextRect = measureBoardMetrics();
        const currentDrag = activeDragRef.current;
        if (currentDrag && nextRect && currentDrag.pointerType === 'touch') {
          currentDrag.touchOffsetY = -(nextRect.height / BOARD_SIZE) * 1.65;
        }
      };

      const handleFinish = (ev: PointerEvent) => {
        const currentDrag = activeDragRef.current;
        if (!currentDrag || ev.pointerId !== currentDrag.pointerId) return;

        const shouldPlace = ev.type === 'pointerup' && currentDrag.hasMoved;
        const snapped = shouldPlace
          ? getSnappedCellFromPointer(
              currentDrag.pieceIndex,
              ev.clientX,
              ev.clientY,
              currentDrag.touchOffsetY
            )
          : null;

        cancelActiveDrag();

        if (snapped && snapped.isValid) {
          executeMoveRef.current(currentDrag.pieceIndex, snapped.row, snapped.col);
        }
      };

      const handleBlur = () => {
        cancelActiveDrag();
      };

      window.addEventListener('pointermove', handleMove, { passive: false });
      window.addEventListener('pointerup', handleFinish);
      window.addEventListener('pointercancel', handleFinish);
      window.addEventListener('blur', handleBlur);
      window.addEventListener('resize', handleResize);

      cleanupDragListenersRef.current = () => {
        window.removeEventListener('pointermove', handleMove);
        window.removeEventListener('pointerup', handleFinish);
        window.removeEventListener('pointercancel', handleFinish);
        window.removeEventListener('blur', handleBlur);
        window.removeEventListener('resize', handleResize);
      };

      setSelectedPieceIdx(idx);
      if (lastSnapRef.current !== null) {
        lastSnapRef.current = null;
        setDragTargetRef.current(null);
      }
      setDrag({
        pieceIndex: idx,
        pointerId: e.pointerId,
        pointerType: e.pointerType,
        cellSize,
        gap,
      });
      soundEngine.playPickup();
    },
    [
      isPaused,
      gameOverState.open,
      victoryState.open,
      cancelActiveDrag,
      applyOverlayTransform,
      getSnappedCellFromPointer,
      measureBoardMetrics,
    ]
  );

  const handleUndo = () => {
    if (!session.undoSnapshot) return;
    soundEngine.playClick();
    hapticsManager.light();
    const snap = session.undoSnapshot;
    setActiveHint(null);
    setSelectedPieceIdx(null);
    onUpdateSession({
      ...session,
      board: snap.board,
      tray: snap.tray,
      score: snap.score,
      linesCleared: snap.linesCleared,
      combosAchieved: snap.combosAchieved,
      streak: snap.streak,
      movesUsed: snap.movesUsed,
      undoSnapshot: null, // Prevent repeated undo abuse
    });
  };

  const handleHint = () => {
    if (session.hintsRemaining <= 0) {
      soundEngine.playInvalid();
      showBanner('No hints remaining this match');
      return;
    }
    const hint = computeBestHint(session.board, session.tray);
    if (!hint) {
      soundEngine.playInvalid();
      showBanner('No valid moves remain on this board');
      return;
    }
    soundEngine.playPickup();
    hapticsManager.light();
    setActiveHint(hint);
    setSelectedPieceIdx(hint.pieceIndex);
    onUpdateSession({
      ...session,
      hintsRemaining: session.hintsRemaining - 1,
    });
    showBanner(hint.reason);
  };

  const handleTrayPointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      const slot = (e.target as HTMLElement | null)?.closest('[data-tray-idx]');
      if (!slot) return;
      const idx = Number(slot.getAttribute('data-tray-idx'));
      if (Number.isInteger(idx)) {
        startPieceDrag(idx, e);
      }
    },
    [startPieceDrag]
  );

  const handleBoardCellTap = useCallback((row: number, col: number) => {
    const idx = selectedPieceIdxRef.current;
    if (idx === null) return;
    const piece = trayRef.current[idx];
    if (!piece || piece.used) return;
    executeMoveRef.current(idx, row, col);
  }, []);

  const displayBestScore = Math.max(
    save.stats.classicBestScore,
    session.mode === 'classic' ? session.score : 0
  );

  // Objective progress calculation for Campaign & Daily modes
  const objectiveProgress = useMemo(() => {
    const obj = campaignConfig?.objective ?? dailyConfig?.objective;
    if (!obj) return null;

    if (obj.type === 'SCORE') {
      const pct = Math.min(100, Math.round((session.score / obj.targetScore) * 100));
      return {
        label: obj.description,
        valueText: `${session.score.toLocaleString()} / ${obj.targetScore.toLocaleString()}`,
        pct,
      };
    }
    if (obj.type === 'LINES') {
      const pct = Math.min(100, Math.round((session.linesCleared / obj.targetLines) * 100));
      return {
        label: obj.description,
        valueText: `${session.linesCleared} / ${obj.targetLines} lines`,
        pct,
      };
    }
    const linesPct = Math.min(1, session.linesCleared / Math.max(1, obj.targetLines));
    const comboPct = Math.min(1, session.combosAchieved / Math.max(1, obj.targetCombos));
    const pct = Math.round(((linesPct + comboPct) / 2) * 100);
    return {
      label: obj.description,
      valueText: `${session.linesCleared}/${obj.targetLines} lines · ${session.combosAchieved}/${obj.targetCombos} combo`,
      pct,
    };
  }, [campaignConfig, dailyConfig, session.score, session.linesCleared, session.combosAchieved]);

  return (
    <div className="h-full w-full flex flex-col items-center justify-between px-3 sm:px-6 py-3 sm:py-4 select-none touch-none overflow-hidden">
      {/* Top HUD matching Reference #2 */}
      <header className="w-full max-w-[440px] flex items-center justify-between gap-2 shrink-0">
        <div className="flex flex-col">
          <span className="text-[11px] uppercase tracking-wider text-indigo-200/75 font-semibold">
            {t(lang, 'score')}
          </span>
          <span className="font-display font-black text-2xl sm:text-3xl text-white tabular-nums leading-none">
            {session.score.toLocaleString()}
          </span>
        </div>

        <div className="flex flex-col items-center text-center">
          {session.mode === 'classic' ? (
            <>
              <div className="flex items-center gap-1 text-[11px] uppercase tracking-wider text-indigo-200/75 font-semibold">
                <Crown className="w-3.5 h-3.5 text-amber-400" />
                <span>{t(lang, 'bestScore')}</span>
                {(session.startingBestScore ?? 0) > 0 &&
                  session.score > (session.startingBestScore ?? 0) && (
                    <span className="ml-1 px-1.5 py-0.5 rounded bg-amber-400 text-[#1e1338] text-[9px] font-black leading-none">
                      NEW
                    </span>
                  )}
              </div>
              <span className="font-display font-black text-xl sm:text-2xl text-amber-300 tabular-nums leading-none mt-0.5">
                {displayBestScore.toLocaleString()}
              </span>
            </>
          ) : session.mode === 'campaign' && campaignConfig ? (
            <>
              <span className="text-[11px] uppercase tracking-wider text-cyan-300 font-bold">
                Ch.{campaignConfig.chapter} · {campaignConfig.title}
              </span>
              <span className="text-xs text-indigo-100/85 font-semibold tabular-nums mt-0.5">
                {campaignConfig.moveLimit !== null
                  ? `${Math.max(0, campaignConfig.moveLimit - session.movesUsed)} moves left`
                  : `${session.linesCleared} lines cleared`}
              </span>
            </>
          ) : (
            <>
              <span className="text-[11px] uppercase tracking-wider text-cyan-300 font-bold">
                Daily Challenge
              </span>
              <span className="text-xs text-indigo-100/85 font-semibold tabular-nums mt-0.5">
                {session.linesCleared} lines cleared
              </span>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => {
            soundEngine.playClick();
            onSetPaused(true);
          }}
          className="w-11 h-11 rounded-full bg-gradient-to-b from-purple-500 to-indigo-700 border border-indigo-300/40 shadow-md flex items-center justify-center shrink-0 active:scale-95 transition-transform"
          aria-label="Pause Game"
        >
          <Pause className="w-5 h-5 text-white fill-white" />
        </button>
      </header>

      {/* Secondary Sub-HUD: Lines / Streak or Campaign/Daily Objective Progress */}
      <div className="w-full max-w-[440px] shrink-0 my-1">
        {objectiveProgress ? (
          <div className="rounded-xl bg-[#14194b]/90 border border-indigo-400/25 px-3 py-1.5">
            <div className="flex items-center justify-between text-xs gap-2 mb-1">
              <span className="flex items-center gap-1.5 font-semibold text-indigo-100 truncate">
                <Target className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                {objectiveProgress.label}
              </span>
              <span className="font-bold text-cyan-300 tabular-nums shrink-0">
                {objectiveProgress.valueText}
              </span>
            </div>
            <div className="w-full h-1.5 rounded-full bg-[#0a0d2d] overflow-hidden">
              <div
                className="h-full w-full origin-left bg-gradient-to-r from-cyan-400 to-amber-400 transition-transform duration-200"
                style={{ transform: `scaleX(${Math.max(0, Math.min(1, objectiveProgress.pct / 100))})` }}
              />
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-center gap-4 text-xs text-indigo-200/85 font-semibold">
            <span className="tabular-nums">
              {t(lang, 'lines')}: <strong className="text-white">{session.linesCleared}</strong>
            </span>
            {session.streak > 0 && (
              <span className="flex items-center gap-1 text-amber-300 tabular-nums">
                <Flame className="w-3.5 h-3.5 fill-amber-400" />
                Streak x{session.streak}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Transient Hint / Status Toast */}
      <div className="h-5 flex items-center justify-center shrink-0">
        {statusBanner && (
          <div className="text-xs font-semibold text-amber-300 bg-[#151a4e]/95 border border-amber-400/35 px-3 py-0.5 rounded-full shadow">
            {statusBanner}
          </div>
        )}
      </div>

      {/* 8x8 Board */}
      <div className="w-full flex items-center justify-center flex-1 min-h-0">
        <BoardStage
          boardRef={boardRef}
          board={session.board}
          tray={session.tray}
          dragPieceIndex={drag?.pieceIndex ?? null}
          setDragTargetRef={setDragTargetRef}
          blockThemeId={save.settings.activeBlockThemeId}
          bgThemeId={save.settings.activeBgThemeId}
          clearingEffect={clearingEffect}
          smashBurst={smashBurst}
          placementBurst={placementBurst}
          activeHint={activeHint}
          scorePopup={scorePopup}
          onBoardCellClick={handleBoardCellTap}
        />
      </div>

      {/* 3-Piece Tray matching Reference #2 */}
      <div
        onPointerDown={handleTrayPointerDown}
        className="w-full max-w-[440px] mt-2 rounded-2xl bg-[#101542]/95 border border-indigo-400/30 px-3 py-2.5 grid grid-cols-3 gap-2 items-center justify-items-center min-h-[86px] sm:min-h-[96px] shrink-0 shadow-inner touch-none select-none"
      >
        {session.tray.map((piece, idx) => {
          const isBeingDragged = drag?.pieceIndex === idx;
          const isSelected = selectedPieceIdx === idx;
          const isHintPiece = activeHint?.pieceIndex === idx;
          const maxDim = Math.max(
            piece.shape.matrix.length,
            piece.shape.matrix[0].length
          );
          const cellSize = maxDim >= 5 ? 13 : maxDim === 4 ? 16 : maxDim === 3 ? 20 : 24;

          return (
            <div
              key={`tray_${idx}_${piece.uid}`}
              data-tray-idx={idx}
              className={`w-full h-[70px] sm:h-[78px] rounded-xl flex items-center justify-center touch-none cursor-grab active:cursor-grabbing ${
                piece.used
                  ? 'opacity-0 pointer-events-none'
                  : isBeingDragged
                  ? 'opacity-20 scale-90'
                  : isHintPiece
                  ? 'ring-2 ring-amber-300 bg-amber-400/10'
                  : isSelected
                  ? 'ring-2 ring-cyan-300/70 bg-indigo-500/15'
                  : 'hover:bg-white/5'
              }`}
              role="button"
              tabIndex={piece.used ? -1 : 0}
              aria-label={`${piece.shape.name} block piece`}
            >
              {!piece.used && (
                <PiecePreview
                  shape={piece.shape}
                  color={piece.color}
                  blockThemeId={save.settings.activeBlockThemeId}
                  cellSize={cellSize}
                />
              )}
            </div>
          );
        })}
      </div>

      {/* Bottom Action Bar: Undo left, Hint right (matching Reference #2) */}
      <footer className="w-full max-w-[440px] flex items-center justify-between gap-3 pt-2.5 shrink-0">
        <button
          type="button"
          onClick={handleUndo}
          disabled={!session.undoSnapshot}
          className={`bm-btn-indigo min-h-[46px] rounded-2xl px-5 py-2.5 font-display font-bold text-sm flex items-center gap-2 transition-opacity ${
            !session.undoSnapshot ? 'opacity-45 cursor-not-allowed' : ''
          }`}
        >
          <Undo2 className="w-4 h-4 text-purple-300" />
          <span>{t(lang, 'undo')}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            soundEngine.playClick();
            onRestartSession();
          }}
          className="bm-btn-indigo min-h-[46px] min-w-[46px] rounded-2xl px-3 flex items-center justify-center"
          aria-label={t(lang, 'restart')}
        >
          <RotateCcw className="w-4 h-4 text-cyan-300" />
        </button>

        <button
          type="button"
          onClick={handleHint}
          className="bm-btn-gold min-h-[46px] rounded-2xl px-5 py-2.5 font-display font-extrabold text-sm flex items-center gap-2 relative"
        >
          <Lightbulb className="w-4 h-4" />
          <span>{t(lang, 'hint')}</span>
          <span className="ml-0.5 w-5 h-5 rounded-full bg-purple-700 text-white text-[11px] font-black inline-flex items-center justify-center tabular-nums">
            {session.hintsRemaining}
          </span>
        </button>
      </footer>

      {/* Persistent GPU-accelerated Floating Dragged Piece (transform & opacity managed imperatively) */}
      <div
        ref={dragOverlayRef}
        className="pointer-events-none fixed left-0 top-0 z-50 bm-drag-overlay"
        style={{
          opacity: 0,
          transform: 'translate3d(-9999px, -9999px, 0)',
        }}
        aria-hidden="true"
      >
        {drag && !session.tray[drag.pieceIndex]?.used && (
          <PiecePreview
            shape={session.tray[drag.pieceIndex].shape}
            color={session.tray[drag.pieceIndex].color}
            blockThemeId={save.settings.activeBlockThemeId}
            cellSize={drag.cellSize}
            gap={drag.gap}
          />
        )}
      </div>

      {/* Modals (mounted only when active to avoid idle re-render work during moves & drags) */}
      {isPaused && !gameOverState.open && !victoryState.open && (
        <PauseModal
          open
          soundEnabled={save.settings.soundEnabled}
          language={lang}
          onResume={() => {
            soundEngine.playClick();
            onSetPaused(false);
          }}
          onRestart={() => {
            soundEngine.playClick();
            onSetPaused(false);
            onRestartSession();
          }}
          onRequestHome={() => {
            soundEngine.playClick();
            setConfirmAbandonOpen(true);
          }}
          onToggleSound={onToggleSound}
        />
      )}

      {confirmAbandonOpen && (
        <ConfirmModal
          open
          title="Return to Home?"
          message="Your current board progress is saved automatically. Do you want to leave the active match?"
          confirmLabel="Go Home"
          onConfirm={() => {
            setConfirmAbandonOpen(false);
            onSetPaused(false);
            onExitToHome();
          }}
          onCancel={() => setConfirmAbandonOpen(false)}
        />
      )}

      {gameOverState.open && (
        <GameOverModal
          open
          score={session.score}
          bestScore={displayBestScore}
          linesCleared={session.linesCleared}
          coinsEarned={gameOverState.coinsEarned}
          isNewRecord={gameOverState.isNewRecord}
          reasonText={gameOverState.reasonText}
          language={lang}
          onRetry={() => {
            soundEngine.playClick();
            setGameOverState((prev) => ({ ...prev, open: false }));
            onRestartSession();
          }}
          onHome={() => {
            soundEngine.playClick();
            onExitToHome();
          }}
        />
      )}

      {victoryState.open && (
        <LevelCompleteModal
          open
          title={
            session.mode === 'daily'
              ? 'Daily Challenge Complete!'
              : `Level ${session.levelId} Complete!`
          }
          subtitle={
            campaignConfig?.objective.description ??
            dailyConfig?.objective.description ??
            'Objective Complete!'
          }
          stars={victoryState.stars}
          score={session.score}
          coinsEarned={victoryState.coinsEarned}
          xpEarned={victoryState.xpEarned}
          hasNextLevel={
            session.mode === 'campaign' &&
            (session.levelId ?? 6000) < 6000
          }
          language={lang}
          onNextLevel={() => {
            soundEngine.playClick();
            setVictoryState((prev) => ({ ...prev, open: false }));
            if (session.levelId) onNextLevel(session.levelId + 1);
          }}
          onReplay={() => {
            soundEngine.playClick();
            setVictoryState((prev) => ({ ...prev, open: false }));
            onRestartSession();
          }}
          onHome={() => {
            soundEngine.playClick();
            onExitToHome();
          }}
        />
      )}
    </div>
  );
};
