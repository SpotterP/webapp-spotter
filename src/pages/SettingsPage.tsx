import { useSyncExternalStore } from 'react';
import { LanguageSelect } from '../components/LanguageSelect';
import { useI18n } from '../i18n';
import {
  VISUAL_THEMES,
  getTheme,
  getVisualTheme,
  setTheme,
  setVisualTheme,
  subscribeTheme,
  subscribeVisualTheme,
} from '../theme';
import type { Theme } from '../theme';
import { canShareUsage, setShareUsage, subscribeUsage } from '../usageConsent';

export function SettingsPage() {
  const { t } = useI18n();
  const theme = useSyncExternalStore(subscribeTheme, getTheme);
  const visualTheme = useSyncExternalStore(subscribeVisualTheme, getVisualTheme);
  const shareUsage = useSyncExternalStore(subscribeUsage, canShareUsage);

  const themes: Array<{ value: Theme; label: string }> = [
    { value: 'dark', label: t('settings.themeDark') },
    { value: 'light', label: t('settings.themeLight') },
  ];

  return (
    <>
      <h1 className="display-lg">{t('settings.title')}</h1>

      <div className="card settings">
        <div className="field">
          <label htmlFor="settings-lang">{t('settings.language')}</label>
          <LanguageSelect id="settings-lang" />
          <small className="caption muted">{t('settings.languageHelp')}</small>
        </div>

        <fieldset className="field settings__theme">
          <legend>{t('settings.theme')}</legend>
          <div className="segmented">
            {themes.map((option) => (
              <button
                key={option.value}
                type="button"
                className={`button button--secondary${theme === option.value ? ' is-active' : ''}`}
                aria-pressed={theme === option.value}
                onClick={() => setTheme(option.value)}
              >
                {option.label}
              </button>
            ))}
          </div>
          <small className="caption muted">{t('settings.themeHelp')}</small>
        </fieldset>

        <fieldset className="field settings__theme">
          <legend>{t('settings.visualTheme')}</legend>
          <div className="visual-themes">
            {VISUAL_THEMES.map((option) => {
              const isSelected = visualTheme === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  className={`visual-theme-option${isSelected ? ' is-active' : ''}`}
                  aria-pressed={isSelected}
                  onClick={() => setVisualTheme(option.id)}
                >
                  <span className="visual-theme-option__swatch" aria-hidden="true">
                    <span className="visual-theme-option__bands">
                      {option.swatches.map((color, index) => (
                        <span
                          key={`${option.id}-${index}`}
                          className="visual-theme-option__band"
                          style={{ backgroundColor: color }}
                        />
                      ))}
                    </span>
                    {isSelected && (
                      <span className="visual-theme-option__check">
                        <svg
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="3"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <polyline points="20 6 9 17 4 12" />
                        </svg>
                      </span>
                    )}
                  </span>
                  <span className="visual-theme-option__body">
                    <span className="visual-theme-option__name">
                      {t(`settings.visualTheme.${option.id}`)}
                    </span>
                    <span className="visual-theme-option__desc">
                      {t(`settings.visualTheme.${option.id}Desc`)}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
          <small className="caption muted">{t('settings.visualThemeHelp')}</small>
        </fieldset>

        <div className="settings__usage">
          <label htmlFor="settings-usage">{t('settings.usage')}</label>
          <input
            id="settings-usage"
            type="checkbox"
            role="switch"
            className="switch"
            checked={shareUsage}
            aria-describedby="settings-usage-help"
            onChange={(event) => setShareUsage(event.target.checked)}
          />
          <small id="settings-usage-help" className="caption muted">
            {t('settings.usageHelp')}
          </small>
        </div>
      </div>
    </>
  );
}
