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
  DragPreviewState,
  GameBoard,
  ScorePopup,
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
  cloneBoard,
  findCompletedLines,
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
  startX: number;
  startY: number;
}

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
  const dragOverlayRef = useRef<HTMLDivElement | null>(null);
  const latestPointerRef = useRef<{ x: number; y: number } | null>(null);
  const rafIdRef = useRef<number | null>(null);
  const announcedNewBestRef = useRef<boolean>(false);

  const [drag, setDrag] = useState<DragSession | null>(null);
  const [dragTarget, setDragTarget] = useState<{ row: number; col: number } | null>(
    null
  );
  const [selectedPieceIdx, setSelectedPieceIdx] = useState<number | null>(null);
  const [clearingRows, setClearingRows] = useState<number[]>([]);
  const [clearingCols, setClearingCols] = useState<number[]>([]);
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

  // Reset transient UI state when switching level/mode/restarting
  useEffect(() => {
    setDrag(null);
    setDragTarget(null);
    setSelectedPieceIdx(null);
    setClearingRows([]);
    setClearingCols([]);
    setActiveHint(null);
    setStatusBanner(null);
    announcedNewBestRef.current =
      session.mode === 'classic' &&
      typeof session.startingBestScore === 'number' &&
      session.startingBestScore > 0 &&
      session.score > session.startingBestScore;
    setGameOverState({ open: false, coinsEarned: 0, isNewRecord: false });
    setVictoryState({ open: false, stars: 3, coinsEarned: 0, xpEarned: 0 });
  }, [session.startedAt, session.levelId, session.mode]);

  const showBanner = useCallback((msg: string) => {
    setStatusBanner(msg);
    window.setTimeout(() => {
      setStatusBanner((prev) => (prev === msg ? null : prev));
    }, 2200);
  }, []);

  // Compute snapped grid (row, col) from pointer coordinates without triggering layout reflow during drag
  const getSnappedCellFromPointer = useCallback(
    (
      pieceIndex: number,
      clientX: number,
      clientY: number,
      pointerType: string
    ): { row: number; col: number } | null => {
      const rect = boardRectRef.current ?? boardRef.current?.getBoundingClientRect() ?? null;
      const piece = session.tray[pieceIndex];
      if (!rect || !piece || piece.used) return null;

      const cellW = rect.width / BOARD_SIZE;
      const cellH = rect.height / BOARD_SIZE;

      // Lift dragged piece above finger on touch screens so thumb doesn't occlude target cells
      const yOffset = pointerType === 'touch' ? -cellH * 2.1 : 0;
      const targetCenterX = clientX;
      const targetCenterY = clientY + yOffset;

      const shapeRows = piece.shape.matrix.length;
      const shapeCols = piece.shape.matrix[0].length;

      const margin = cellW * 1.4;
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

      return {
        row: Math.round(rawRow),
        col: Math.round(rawCol),
      };
    },
    [session.tray]
  );

  const dragPreview = useMemo<DragPreviewState | null>(() => {
    if (!drag || !dragTarget) return null;
    const piece = session.tray[drag.pieceIndex];
    if (!piece || piece.used) return null;

    const { row, col } = dragTarget;
    const isValid = canPlacePiece(session.board, piece.shape, row, col);
    let wouldClearRows: number[] = [];
    let wouldClearCols: number[] = [];

    if (isValid) {
      const simBoard = placePieceOnBoard(
        session.board,
        piece.shape,
        row,
        col,
        piece.color
      );
      const lines = findCompletedLines(simBoard);
      wouldClearRows = lines.rows;
      wouldClearCols = lines.cols;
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
  }, [drag, dragTarget, session.board, session.tray]);

  const executeMove = useCallback(
    (pieceIndex: number, row: number, col: number) => {
      const piece = session.tray[pieceIndex];
      if (!piece || piece.used) return false;
      if (!canPlacePiece(session.board, piece.shape, row, col)) {
        soundEngine.playInvalid();
        hapticsManager.error();
        return false;
      }

      setActiveHint(null);
      setSelectedPieceIdx(null);

      // Save exact snapshot for Undo before applying move
      const undoSnapshot = {
        board: cloneBoard(session.board),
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

      if (totalLines > 0) {
        setClearingRows(rows);
        setClearingCols(cols);
        window.setTimeout(() => {
          setClearingRows([]);
          setClearingCols([]);
        }, 320);

        soundEngine.playClear(totalLines);
        hapticsManager.medium();

        const sub =
          totalLines >= 2
            ? `COMBO x${totalLines}!`
            : scoreRes.nextStreak > 1
            ? `STREAK x${scoreRes.nextStreak}`
            : undefined;
        setScorePopup({
          id: Date.now(),
          text: `+${scoreRes.totalPoints}`,
          subtext: sub,
        });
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
        onUpdateSession(null);
        onRecordRunCompletion({
          mode: 'campaign',
          score: nextScore,
          linesCleared: nextLines,
          combosAchieved: nextCombos,
          highestComboLines: totalLines,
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
        onUpdateSession(null);
        onRecordRunCompletion({
          mode: 'daily',
          score: nextScore,
          linesCleared: nextLines,
          combosAchieved: nextCombos,
          highestComboLines: totalLines,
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

        onUpdateSession(null);
        onRecordRunCompletion({
          mode: session.mode,
          score: nextScore,
          linesCleared: nextLines,
          combosAchieved: nextCombos,
          highestComboLines: totalLines,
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
      save.dailyCompletedDates,
      save.stats.classicBestScore,
      showBanner,
      onUpdateSession,
      onRecordRunCompletion,
    ]
  );

  // GPU-accelerated rAF drag loop: updates overlay transform directly at 60-120fps,
  // and only triggers React state updates when the snapped target cell changes.
  useEffect(() => {
    if (!drag) return;

    const applyVisualTransform = (clientX: number, clientY: number) => {
      const overlay = dragOverlayRef.current;
      if (!overlay) return;
      const yPos = drag.pointerType === 'touch' ? clientY - 68 : clientY;
      overlay.style.transform = `translate3d(${clientX}px, ${yPos}px, 0) translate(-50%, -50%) scale(1.06)`;
    };

    applyVisualTransform(drag.startX, drag.startY);

    const flushFrame = () => {
      rafIdRef.current = null;
      const pt = latestPointerRef.current;
      if (!pt) return;
      applyVisualTransform(pt.x, pt.y);

      const snapped = getSnappedCellFromPointer(
        drag.pieceIndex,
        pt.x,
        pt.y,
        drag.pointerType
      );
      setDragTarget((prev) => {
        if (!prev && !snapped) return prev;
        if (prev && snapped && prev.row === snapped.row && prev.col === snapped.col) {
          return prev;
        }
        return snapped;
      });
    };

    const handleMove = (e: PointerEvent) => {
      if (e.pointerId !== drag.pointerId) return;
      e.preventDefault();
      latestPointerRef.current = { x: e.clientX, y: e.clientY };
      if (rafIdRef.current === null) {
        rafIdRef.current = window.requestAnimationFrame(flushFrame);
      }
    };

    const handleResize = () => {
      boardRectRef.current = boardRef.current?.getBoundingClientRect() ?? null;
    };

    const handleUp = (e: PointerEvent) => {
      if (e.pointerId !== drag.pointerId) return;
      if (rafIdRef.current !== null) {
        window.cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
      const snapped = getSnappedCellFromPointer(
        drag.pieceIndex,
        e.clientX,
        e.clientY,
        drag.pointerType
      );
      latestPointerRef.current = null;
      setDrag(null);
      setDragTarget(null);
      if (snapped) {
        executeMove(drag.pieceIndex, snapped.row, snapped.col);
      }
    };

    window.addEventListener('pointermove', handleMove, { passive: false });
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleUp);
    window.addEventListener('resize', handleResize);

    return () => {
      if (rafIdRef.current !== null) {
        window.cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleUp);
      window.removeEventListener('resize', handleResize);
    };
  }, [drag, getSnappedCellFromPointer, executeMove]);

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

  const handleBoardCellTap = (row: number, col: number) => {
    if (selectedPieceIdx === null) return;
    const piece = session.tray[selectedPieceIdx];
    if (!piece || piece.used) return;
    executeMove(selectedPieceIdx, row, col);
  };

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

  const hintPiece =
    activeHint !== null ? session.tray[activeHint.pieceIndex] ?? null : null;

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
                className="h-full bg-gradient-to-r from-cyan-400 to-amber-400 transition-all duration-300"
                style={{ width: `${objectiveProgress.pct}%` }}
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

      {/* 10x10 Board */}
      <div className="w-full flex items-center justify-center flex-1 min-h-0">
        <GameBoard
          boardRef={boardRef}
          board={session.board}
          blockThemeId={save.settings.activeBlockThemeId}
          bgThemeId={save.settings.activeBgThemeId}
          dragPreview={dragPreview}
          clearingRows={clearingRows}
          clearingCols={clearingCols}
          activeHint={activeHint}
          hintShape={hintPiece?.shape ?? null}
          hintColor={hintPiece?.color ?? null}
          scorePopup={scorePopup}
          onBoardCellClick={handleBoardCellTap}
        />
      </div>

      {/* 3-Piece Tray matching Reference #2 */}
      <div className="w-full max-w-[440px] mt-2 rounded-2xl bg-[#101542]/95 border border-indigo-400/30 px-3 py-2.5 grid grid-cols-3 gap-2 items-center justify-items-center min-h-[86px] sm:min-h-[96px] shrink-0 shadow-inner">
        {session.tray.map((piece, idx) => {
          const isBeingDragged = drag?.pieceIndex === idx;
          const isSelected = selectedPieceIdx === idx;
          const isHintPiece = activeHint?.pieceIndex === idx;
          const maxDim = Math.max(
            piece.shape.matrix.length,
            piece.shape.matrix[0].length
          );
          const cellSize = maxDim >= 5 ? 12 : maxDim === 4 ? 14 : maxDim === 3 ? 17 : 20;

          return (
            <div
              key={piece.uid}
              onPointerDown={(e) => {
                if (piece.used || isPaused || gameOverState.open || victoryState.open) {
                  return;
                }
                e.preventDefault();
                boardRectRef.current =
                  boardRef.current?.getBoundingClientRect() ?? null;
                soundEngine.playPickup();
                setSelectedPieceIdx(idx);
                latestPointerRef.current = { x: e.clientX, y: e.clientY };
                setDragTarget(
                  getSnappedCellFromPointer(
                    idx,
                    e.clientX,
                    e.clientY,
                    e.pointerType
                  )
                );
                setDrag({
                  pieceIndex: idx,
                  pointerId: e.pointerId,
                  pointerType: e.pointerType,
                  startX: e.clientX,
                  startY: e.clientY,
                });
              }}
              className={`w-full h-[70px] sm:h-[78px] rounded-xl flex items-center justify-center touch-none cursor-grab active:cursor-grabbing transition-transform ${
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

      {/* GPU-accelerated Floating Dragged Piece */}
      {drag && !session.tray[drag.pieceIndex]?.used && (
        <div
          ref={dragOverlayRef}
          className="pointer-events-none fixed left-0 top-0 z-50 bm-drag-overlay"
          style={{
            transform: `translate3d(${drag.startX}px, ${
              drag.pointerType === 'touch' ? drag.startY - 68 : drag.startY
            }px, 0) translate(-50%, -50%) scale(1.06)`,
          }}
        >
          <PiecePreview
            shape={session.tray[drag.pieceIndex].shape}
            color={session.tray[drag.pieceIndex].color}
            blockThemeId={save.settings.activeBlockThemeId}
            cellSize={30}
            gap={3}
          />
        </div>
      )}

      {/* Modals */}
      <PauseModal
        open={isPaused && !gameOverState.open && !victoryState.open}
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

      <ConfirmModal
        open={confirmAbandonOpen}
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

      <GameOverModal
        open={gameOverState.open}
        score={session.score}
        bestScore={displayBestScore}
        linesCleared={session.linesCleared}
        coinsEarned={gameOverState.coinsEarned}
        isNewRecord={gameOverState.isNewRecord}
        reasonText={gameOverState.reasonText}
        language={lang}
        onRetry={() => {
          soundEngine.playClick();
          onRestartSession();
        }}
        onHome={() => {
          soundEngine.playClick();
          onExitToHome();
        }}
      />

      <LevelCompleteModal
        open={victoryState.open}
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
          if (session.levelId) onNextLevel(session.levelId + 1);
        }}
        onReplay={() => {
          soundEngine.playClick();
          onRestartSession();
        }}
        onHome={() => {
          soundEngine.playClick();
          onExitToHome();
        }}
      />
    </div>
  );
};
