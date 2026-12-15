import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  AppearanceSettings,
  applyAppearanceCssVariables,
  DEFAULT_APPEARANCE_SETTINGS,
  loadAppearanceSettings,
  saveAppearanceSettings,
} from '../utils/appearanceSettings';

interface AppearanceContextValue {
  appearance: AppearanceSettings;
  isCustomizerOpen: boolean;
  openCustomizer: () => void;
  closeCustomizer: () => void;
  updateAndSaveAppearance: (next: AppearanceSettings) => void;
  resetAppearance: () => void;
}

const AppearanceContext = createContext<AppearanceContextValue | null>(null);

export const AppearanceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [appearance, setAppearance] = useState<AppearanceSettings>(() => loadAppearanceSettings());
  const [isCustomizerOpen, setIsCustomizerOpen] = useState(false);

  useEffect(() => {
    applyAppearanceCssVariables(appearance);
  }, [appearance]);

  const updateAndSaveAppearance = (next: AppearanceSettings) => {
    const saved = saveAppearanceSettings(next);
    setAppearance(saved);
    applyAppearanceCssVariables(saved);
  };

  const resetAppearance = () => {
    const saved = saveAppearanceSettings(DEFAULT_APPEARANCE_SETTINGS);
    setAppearance(saved);
    applyAppearanceCssVariables(saved);
  };

  return (
    <AppearanceContext.Provider
      value={{
        appearance,
        isCustomizerOpen,
        openCustomizer: () => setIsCustomizerOpen(true),
        closeCustomizer: () => setIsCustomizerOpen(false),
        updateAndSaveAppearance,
        resetAppearance,
      }}
    >
      {children}
    </AppearanceContext.Provider>
  );
};

export function useAppearance(): AppearanceContextValue {
  const ctx = useContext(AppearanceContext);
  if (!ctx) {
    return {
      appearance: DEFAULT_APPEARANCE_SETTINGS,
      isCustomizerOpen: false,
      openCustomizer: () => {},
      closeCustomizer: () => {},
      updateAndSaveAppearance: () => {},
      resetAppearance: () => {},
    };
  }
  return ctx;
}
