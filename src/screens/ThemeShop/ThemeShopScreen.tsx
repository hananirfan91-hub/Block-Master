import React, { useState } from 'react';
import { ArrowLeft, Check, Lock, Palette } from 'lucide-react';
import { BACKGROUND_THEMES, BLOCK_THEMES } from '../../game/themes/themesCatalog';
import { PersistedSaveData, ThemeItem } from '../../types/game';

interface ThemeShopScreenProps {
  save: PersistedSaveData;
  onBack: () => void;
  onUnlockTheme: (theme: ThemeItem) => void;
  onApplyTheme: (theme: ThemeItem) => void;
}

export const ThemeShopScreen: React.FC<ThemeShopScreenProps> = ({
  save,
  onBack,
  onUnlockTheme,
  onApplyTheme,
}) => {
  const [tab, setTab] = useState<'blocks' | 'backgrounds'>('blocks');
  const items = tab === 'blocks' ? BLOCK_THEMES : BACKGROUND_THEMES;
  const activeId =
    tab === 'blocks'
      ? save.settings.activeBlockThemeId
      : save.settings.activeBgThemeId;

  const [selectedItem, setSelectedItem] = useState<ThemeItem>(
    items.find((i) => i.id === activeId) ?? items[0]
  );

  const handleSwitchTab = (nextTab: 'blocks' | 'backgrounds') => {
    setTab(nextTab);
    const list = nextTab === 'blocks' ? BLOCK_THEMES : BACKGROUND_THEMES;
    const currentId =
      nextTab === 'blocks'
        ? save.settings.activeBlockThemeId
        : save.settings.activeBgThemeId;
    setSelectedItem(list.find((i) => i.id === currentId) ?? list[0]);
  };

  const isUnlocked = save.unlockedThemes.includes(selectedItem.id);
  const isApplied = activeId === selectedItem.id;
  const canAfford = save.coins >= selectedItem.cost;

  return (
    <div className="h-full w-full flex flex-col items-center px-4 py-4 overflow-hidden">
      {/* Header matching Reference #6 */}
      <header className="w-full max-w-[440px] flex items-center justify-between gap-2 mb-4 shrink-0">
        <button
          type="button"
          onClick={onBack}
          className="bm-btn-indigo min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center"
          aria-label="Back to Home"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2">
          <Palette className="w-5 h-5 text-pink-300" />
          <h1 className="font-display font-black text-xl text-white">
            Theme Shop
          </h1>
        </div>

        <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#151a4e] border border-indigo-400/35">
          <span className="w-4 h-4 rounded-full bg-gradient-to-b from-yellow-300 to-amber-500 inline-flex items-center justify-center text-[10px] font-black text-amber-950">
            $
          </span>
          <span className="font-display font-extrabold text-sm text-white tabular-nums">
            {save.coins.toLocaleString()}
          </span>
        </div>
      </header>

      <div className="bm-card-panel w-full max-w-[440px] flex-1 rounded-3xl p-4 flex flex-col gap-4 overflow-hidden">
        {/* Segmented Tabs matching Reference #6 */}
        <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-[#10143b] border border-indigo-400/20 shrink-0">
          <button
            type="button"
            onClick={() => handleSwitchTab('blocks')}
            className={`min-h-[42px] rounded-xl font-display font-bold text-sm transition-colors ${
              tab === 'blocks'
                ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow'
                : 'text-indigo-200/75 hover:text-white'
            }`}
          >
            Blocks
          </button>
          <button
            type="button"
            onClick={() => handleSwitchTab('backgrounds')}
            className={`min-h-[42px] rounded-xl font-display font-bold text-sm transition-colors ${
              tab === 'backgrounds'
                ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow'
                : 'text-indigo-200/75 hover:text-white'
            }`}
          >
            Backgrounds
          </button>
        </div>

        {/* Theme Grid */}
        <div className="grid grid-cols-2 gap-3 flex-1 bm-scroll pr-1">
          {items.map((item) => {
            const unlocked = save.unlockedThemes.includes(item.id);
            const applied = activeId === item.id;
            const selected = selectedItem.id === item.id;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelectedItem(item)}
                className={`rounded-2xl p-3 flex flex-col items-center gap-2.5 text-center transition-all border-2 ${
                  selected
                    ? 'border-amber-300 bg-[#1d2466]'
                    : 'border-indigo-400/25 bg-[#121647] hover:border-indigo-300/50'
                }`}
              >
                {/* Mini Visual Swatch */}
                {item.category === 'blocks' ? (
                  <div className="w-full h-20 rounded-xl bg-[#0b1035] p-2 grid grid-cols-3 grid-rows-2 gap-1.5 border border-indigo-400/20">
                    {item.previewColors.slice(0, 6).map((hex, i) => (
                      <div
                        key={i}
                        className="rounded-[4px] bm-block-bevel"
                        style={{ background: hex }}
                      />
                    ))}
                  </div>
                ) : (
                  <div
                    className="w-full h-20 rounded-xl p-2 flex items-end justify-between border"
                    style={{
                      background: item.bgGradient,
                      borderColor: item.borderGlow,
                    }}
                  >
                    <div
                      className="w-9 h-9 rounded-lg border"
                      style={{
                        background: item.boardBg,
                        borderColor: item.borderGlow,
                      }}
                    />
                    <div className="flex gap-1">
                      {item.previewColors.map((hex, i) => (
                        <span
                          key={i}
                          className="w-3 h-3 rounded-full border border-white/30"
                          style={{ background: hex }}
                        />
                      ))}
                    </div>
                  </div>
                )}

                <div className="w-full">
                  <div className="font-display font-bold text-sm text-white truncate">
                    {item.name}
                  </div>
                  <div className="mt-1 flex items-center justify-center gap-1 text-xs font-bold tabular-nums">
                    {applied ? (
                      <span className="text-emerald-300 flex items-center gap-1">
                        <Check className="w-3.5 h-3.5" /> Active
                      </span>
                    ) : unlocked ? (
                      <span className="text-cyan-300">Owned</span>
                    ) : (
                      <span className="text-amber-300 flex items-center gap-1">
                        <Lock className="w-3 h-3" /> {item.cost} Coins
                      </span>
                    )}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Selected Theme Footer Action */}
        <div className="pt-2 border-t border-indigo-400/20 flex flex-col gap-2 shrink-0">
          <div className="flex items-center justify-between text-xs text-indigo-200/85">
            <span className="font-bold text-white">{selectedItem.name}</span>
            <span>{selectedItem.description}</span>
          </div>

          {isApplied ? (
            <button
              type="button"
              disabled
              className="w-full min-h-[48px] rounded-2xl bg-emerald-600/30 border border-emerald-400/40 font-display font-bold text-sm text-emerald-200 flex items-center justify-center gap-2"
            >
              <Check className="w-4 h-4" />
              <span>Currently Applied</span>
            </button>
          ) : isUnlocked ? (
            <button
              type="button"
              onClick={() => onApplyTheme(selectedItem)}
              className="bm-btn-cyan w-full min-h-[48px] rounded-2xl font-display font-bold text-base"
            >
              Apply Theme
            </button>
          ) : (
            <button
              type="button"
              disabled={!canAfford}
              onClick={() => onUnlockTheme(selectedItem)}
              className={`bm-btn-purple w-full min-h-[48px] rounded-2xl font-display font-bold text-base ${
                !canAfford ? 'opacity-50 cursor-not-allowed' : ''
              }`}
            >
              {canAfford
                ? `Unlock Theme (${selectedItem.cost} Coins)`
                : `Need ${selectedItem.cost} Coins`}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
