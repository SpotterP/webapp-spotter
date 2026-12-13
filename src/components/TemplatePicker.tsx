import { useEffect, useRef, useState } from 'react';
import { api, ApiError } from '../api/client';
import { useI18n } from '../i18n';
import type { Workout, WorkoutTemplate } from '../types';

// Diálogo para elegir una plantilla de rutina (GET /workout-templates) y copiarla a las rutinas del usuario
// (POST /workout-templates/:id/copy). Cada plantilla enseña su descripción y sus ejercicios con sus series y
// repeticiones. Al copiar, el diálogo se cierra y avisa con la rutina nueva (que puede llamarse "Pierna (2)").
export function TemplatePicker({
  open,
  onCopied,
  onClose,
}: {
  open: boolean;
  onCopied: (workout: Workout) => void;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const { t, exerciseName } = useI18n();
  const [templates, setTemplates] = useState<WorkoutTemplate[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  // La plantilla que se está copiando: mientras tanto no se puede copiar otra
  const [copying, setCopying] = useState<string | null>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  // Las plantillas se piden cada vez que se abre el diálogo
  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    api
      .workoutTemplates()
      .then(({ templates }) => {
        if (cancelled) return;
        setTemplates(templates);
        setError(null);
      })
      .catch((e) => {
        if (!cancelled) setError(e instanceof ApiError ? e.message : t('errors.loadTemplates'));
      });
    return () => {
      cancelled = true;
    };
  }, [open, t]);

  async function copy(template: WorkoutTemplate) {
    setCopying(template._id);
    setError(null);
    try {
      const { workout } = await api.copyWorkoutTemplate(template._id);
      onCopied(workout);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : t('errors.copyTemplate'));
    } finally {
      setCopying(null);
    }
  }

  return (
    <dialog ref={ref} className="dialog dialog--wide" onCancel={onClose} aria-labelledby="templates-title">
      <h2 id="templates-title" className="display-sm">
        {t('templates.title')}
      </h2>
      <p className="muted body-sm">{t('templates.intro')}</p>

      {error && (
        <p className="notice notice--error" role="alert">
          {error}
        </p>
      )}
      {!error && !templates && <p className="muted">{t('common.loading')}</p>}
      {templates && templates.length === 0 && <p className="empty">{t('templates.empty')}</p>}

      {templates && templates.length > 0 && (
        <ul className="templates">
          {templates.map((template) => (
            <li key={template._id} className="template">
              <h3 className="display-sm">{template.name}</h3>
              {template.description && <p className="body-sm muted">{template.description}</p>}
              <ul className="template__exercises body-sm">
                {template.exercises.map((item) => (
                  <li key={item.exercise._id}>
                    {exerciseName(item.exercise)}
                    <span className="muted">
                      {' '}
                      · {item.sets} × {item.reps}
                    </span>
                  </li>
                ))}
              </ul>
              <button
                type="button"
                className="button button--primary button--small"
                disabled={copying !== null}
                onClick={() => void copy(template)}
              >
                {copying === template._id ? t('templates.copying') : t('templates.copy')}
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="dialog__actions">
        <button type="button" className="button button--secondary" onClick={onClose}>
          {t('common.close')}
        </button>
      </div>
    </dialog>
  );
}
