import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import type { SyntheticEvent } from 'react';
import { api, ApiError } from '../api/client';
import { LANGUAGES, useI18n } from '../i18n';
import type { MessageKey } from '../i18n';
import { MEAL_TIMES } from '../types';
import type { DayMeals, Food, Meal, MealEstimateAudio, MealEstimatePhoto, MealTime } from '../types';
import { goalStatus, dayMacros, formatGrams, groupByMealTime, macroShare, mealCalories, parseGrams, todayLocal } from './mealsMath';
import type { MacroTotals } from './mealsMath';
import { MAX_BATCH_ITEMS, chunkIntoBatches, groupAudioByMealTime, pickAudioMime } from './mealsAudio';
import './MealsPage.css';

// Icono de micro, para el botón de grabar
function MicIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="9" y="2" width="6" height="12" rx="3" />
      <path d="M5 10a7 7 0 0 0 14 0" />
      <path d="M12 17v5" />
      <path d="M8 22h8" />
    </svg>
  );
}

// Icono de cámara, para el botón de elegir foto
function CameraIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M14.5 4h-5L7.5 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3.5l-2-3z" />
      <circle cx="12" cy="13" r="3" />
    </svg>
  );
}

// Comidas: Marta busca un alimento, pone los gramos y ve las calorías; lo apunta en su día y ve el total.
export function MealsPage() {
  const { t, lang } = useI18n();
  const [date, setDate] = useState(todayLocal);
  const [day, setDay] = useState<DayMeals | null>(null);
  const [error, setError] = useState<string | null>(null);
  // El objetivo de calorías al día del usuario. Es null si no lo ha puesto (o si no se ha podido pedir)
  const [goal, setGoal] = useState<number | null>(null);

  // Buscador de alimentos
  const [text, setText] = useState('');
  const [search, setSearch] = useState('');
  const [foods, setFoods] = useState<Food[] | null>(null);
  const [foodsError, setFoodsError] = useState<string | null>(null);

  // El alimento elegido y los gramos que escribe
  const [picked, setPicked] = useState<Food | null>(null);
  const [gramsText, setGramsText] = useState('');
  // La franja donde se apunta. Si no se toca, es snack (igual que en la API)
  const [mealTime, setMealTime] = useState<MealTime>('snack');
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [aiDescription, setAiDescription] = useState('');
  const [aiEstimate, setAiEstimate] = useState<Awaited<ReturnType<typeof api.estimateMeal>> | null>(null);
  const [aiGrams, setAiGrams] = useState<string[]>([]);
  const [estimating, setEstimating] = useState(false);

  // Estimación por audio. Fases: idle (nada), grabando, enviando (la IA está escuchando) y listo
  // (la estimación ya se puede revisar y guardar)
  const [audioPhase, setAudioPhase] = useState<'idle' | 'recording' | 'sending' | 'ready'>('idle');
  const [audioEstimate, setAudioEstimate] = useState<MealEstimateAudio | null>(null);
  // Los items de la estimación, con la franja que el usuario pueda cambiarles
  const [audioRows, setAudioRows] = useState<MealEstimateAudio['items']>([]);
  // Los gramos que el usuario escribe para cada item (texto, porque puede borrarlos para editarlos)
  const [audioGrams, setAudioGrams] = useState<string[]>([]);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [audioSaving, setAudioSaving] = useState(false);
  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  // Si se cancela mientras se para la grabación, el audio se tira y no se envía
  const audioAbortRef = useRef(false);

  // Estimación por foto. Fases: idle (nada), sending (la IA está mirando la foto) y listo
  // (la estimación ya se puede revisar y guardar)
  const [photoPhase, setPhotoPhase] = useState<'idle' | 'sending' | 'ready'>('idle');
  const [photoEstimate, setPhotoEstimate] = useState<MealEstimatePhoto | null>(null);
  // Los items de la estimación, con la franja que el usuario pueda cambiarles
  const [photoRows, setPhotoRows] = useState<MealEstimatePhoto['items']>([]);
  // Los gramos que el usuario escribe para cada item (texto, porque puede borrarlos para editarlos)
  const [photoGrams, setPhotoGrams] = useState<string[]>([]);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [photoSaving, setPhotoSaving] = useState(false);
  // La foto elegida y su vista previa (una URL temporal del Blob, que se libera al cambiarla o al salir)
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const photoPreviewRef = useRef<string | null>(null);

  const loadDay = useCallback(
    (forDate: string) =>
      api
        .myMeals(forDate)
        .then((result) => {
          setDay(result);
          setError(null);
        })
        .catch((e) => setError(e instanceof ApiError ? e.message : t('errors.loadMeals'))),
    [t],
  );

  // El objetivo está en el perfil. Si falla, las comidas se ven igual, sin objetivo
  useEffect(() => {
    api
      .me()
      .then(({ user }) => setGoal(user.calorieGoal ?? null))
      .catch(() => setGoal(null));
  }, []);

  // Al cambiar el día se vuelven a pedir sus comidas
  useEffect(() => {
    void loadDay(date);
  }, [date, loadDay]);

  // Mientras llegan las comidas del día nuevo, no se enseñan las del anterior
  const current = day && day.date === date ? day : null;

  // Espera un momento a que termine de escribir para buscar
  useEffect(() => {
    const timer = setTimeout(() => setSearch(text.trim()), 300);
    return () => clearTimeout(timer);
  }, [text]);

  useEffect(() => {
    let cancelled = false;
    api
      .foods(search)
      .then((result) => {
        if (!cancelled) {
          setFoods(result.foods);
          setFoodsError(null);
        }
      })
      .catch((e) => {
        if (!cancelled) setFoodsError(e instanceof ApiError ? e.message : t('errors.loadFoods'));
      });
    return () => {
      cancelled = true;
    };
  }, [search, t]);

  // Al salir de la página se corta la grabación y se liberan las pistas del micro, para que el
  // navegador no deje la luz de grabación encendida
  useEffect(
    () => () => {
      audioAbortRef.current = true;
      const recorder = recorderRef.current;
      if (recorder && recorder.state !== 'inactive') recorder.stop();
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
      recorderRef.current = null;
      audioChunksRef.current = [];
    },
    [],
  );

  // Al salir de la página se libera la vista previa de la foto para no dejar el Blob abierto
  useEffect(
    () => () => {
      if (photoPreviewRef.current) URL.revokeObjectURL(photoPreviewRef.current);
      photoPreviewRef.current = null;
    },
    [],
  );

  const grams = parseGrams(gramsText);
  // Lo que queda (o lo que se pasa) del objetivo con lo comido ese día
  const status = goalStatus(current?.totalCalories ?? 0, goal ?? 0);
  // Los macros del día y lo que llena cada barra (su parte de los gramos del día)
  const macros = dayMacros(current ?? { meals: [] });
  // El idioma activo, para los números de la página: es y ca con coma decimal, inglés con punto
  const locale = LANGUAGES[lang].locale;
  const macroRows: Array<{ key: keyof MacroTotals; label: MessageKey }> = [
    { key: 'protein', label: 'meals.protein' },
    { key: 'carbs', label: 'meals.carbs' },
    { key: 'fat', label: 'meals.fat' },
  ];

  /** Los gramos de un macro con su unidad y el separador decimal del idioma: «46,5 g» / «46.5 g». */
  const macroGrams = (value: number) => t('meals.gramsShort', { n: formatGrams(value, locale) });

  /** Los macros de una comida, solo los que trae: las comidas antiguas no muestran valores inventados. */
  const mealMacrosText = (meal: Meal) => {
    const parts: string[] = [];
    if (typeof meal.protein === 'number') parts.push(`${t('meals.protein')} ${macroGrams(meal.protein)}`);
    if (typeof meal.carbs === 'number') parts.push(`${t('meals.carbs')} ${macroGrams(meal.carbs)}`);
    if (typeof meal.fat === 'number') parts.push(`${t('meals.fat')} ${macroGrams(meal.fat)}`);

    return parts.length > 0 ? parts.join(' · ') : null;
  };

  async function onAdd(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!picked) return;
    if (grams === null) {
      setFormError(t('meals.gramsInvalid'));
      return;
    }
    setFormError(null);
    setBusy(true);
    try {
      await api.addMeal({ food: picked._id, grams, date, mealTime });
      setPicked(null);
      setGramsText('');
      await loadDay(date);
    } catch (e) {
      setFormError(e instanceof ApiError ? e.message : t('errors.saveMeal'));
    } finally {
      setBusy(false);
    }
  }

  async function onDelete(mealId: string) {
    try {
      await api.deleteMeal(mealId);
      await loadDay(date);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : t('errors.deleteMeal'));
    }
  }

  async function onEstimate() {
    setEstimating(true);
    setFormError(null);
    setAiEstimate(null);
    try {
      const estimate = await api.estimateMeal(aiDescription.trim());
      setAiEstimate(estimate);
      setAiGrams(estimate.items.map((item) => String(item.grams)));
    } catch (e) {
      setFormError(e instanceof ApiError ? e.message : t('meals.aiError'));
    } finally {
      setEstimating(false);
    }
  }

  async function onSaveEstimate() {
    if (!aiEstimate) return;
    const confirmedGrams = aiGrams.map(parseGrams);
    if (confirmedGrams.some((value) => value === null)) {
      setFormError(t('meals.gramsInvalid'));
      return;
    }
    setBusy(true);
    setFormError(null);
    try {
      await api.addEstimatedMeal({
        items: aiEstimate.items.map(({ estimateToken }, index) => ({ estimateToken, grams: confirmedGrams[index]! })),
        date,
        mealTime,
      });
      setAiEstimate(null);
      setAiDescription('');
      await loadDay(date);
    } catch (e) {
      setFormError(e instanceof ApiError ? e.message : t('meals.aiError'));
    } finally {
      setBusy(false);
    }
  }

  // Empieza a grabar: pide el micro y usa el primer formato que soporte el navegador.
  // Si el permiso se deniega o no hay formato, se avisa y se puede apuntar la comida a mano.
  async function onRecord() {
    setAudioError(null);
    setAudioEstimate(null);
    setAudioRows([]);
    setAudioGrams([]);
    audioAbortRef.current = false;
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      setAudioError(t('meals.audioMicDenied'));
      return;
    }
    const mimeType = pickAudioMime((mime) => MediaRecorder.isTypeSupported(mime));
    if (!mimeType) {
      stream.getTracks().forEach((track) => track.stop());
      setAudioError(t('meals.audioNoFormat'));
      return;
    }
    const recorder = new MediaRecorder(stream, { mimeType });
    audioChunksRef.current = [];
    recorder.ondataavailable = (event) => {
      if (event.data.size > 0) audioChunksRef.current.push(event.data);
    };
    recorder.onstop = () => {
      // Al pararse el recorder se cortan las pistas del micro, se vaya a estimar o a cancelar
      stream.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
      recorderRef.current = null;
      const blob = new Blob(audioChunksRef.current, { type: mimeType });
      audioChunksRef.current = [];
      if (audioAbortRef.current) {
        // Cancelada: el audio se tira, no se envía ni se guarda
        setAudioPhase('idle');
        setAudioEstimate(null);
        setAudioRows([]);
        setAudioGrams([]);
        return;
      }
      void sendAudio(blob);
    };
    streamRef.current = stream;
    recorderRef.current = recorder;
    recorder.start();
    setAudioPhase('recording');
  }

  // Envia la grabación terminada a la IA y muestra lo que ha entendido
  async function sendAudio(blob: Blob) {
    setAudioPhase('sending');
    try {
      const estimate = await api.estimateMealAudio(blob);
      setAudioEstimate(estimate);
      setAudioRows(estimate.items);
      setAudioGrams(estimate.items.map((item) => String(item.grams)));
      setAudioPhase('ready');
    } catch (e) {
      if (e instanceof ApiError && e.status === 422) {
        // Audio vacío o no entendido: se puede grabar otra vez o apuntarlo a mano
        setAudioError(t('meals.audioNotUnderstood'));
      } else if (e instanceof ApiError && e.status === 503) {
        setAudioError(t('meals.audioServiceDown'));
      } else {
        setAudioError(e instanceof ApiError ? e.message : t('meals.audioError'));
      }
      setAudioPhase('idle');
    }
  }

  // Para la grabación; al pararse el recorder se envía el audio a la IA
  function onStopAndEstimate() {
    const recorder = recorderRef.current;
    if (recorder && recorder.state !== 'inactive') recorder.stop();
  }

  // Tira la grabación (o la estimación ya hecha): no se envía ni se guarda, y se libera el micro
  function onAudioCancel() {
    audioAbortRef.current = true;
    const recorder = recorderRef.current;
    if (recorder && recorder.state !== 'inactive') {
      // El onstop se encarga de tirar el audio y de resetear la fase
      recorder.stop();
      return;
    }
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    recorderRef.current = null;
    audioChunksRef.current = [];
    setAudioPhase('idle');
    setAudioEstimate(null);
    setAudioRows([]);
    setAudioGrams([]);
    setAudioError(null);
  }

  // Guarda la estimación por audio: una llamada por franja y, si una franja pasa de 8 items,
  // en tandas de 8 (el límite de la API). Después se recarga el día
  async function onSaveAudioEstimate() {
    if (!audioEstimate) return;
    const confirmedGrams = audioGrams.map(parseGrams);
    if (confirmedGrams.some((value) => value === null)) {
      setAudioError(t('meals.gramsInvalid'));
      return;
    }
    setAudioSaving(true);
    setAudioError(null);
    try {
      const rows = audioRows.map((row, index) => ({ ...row, grams: confirmedGrams[index]! }));
      for (const group of groupAudioByMealTime(rows)) {
        for (const batch of chunkIntoBatches(group.items, MAX_BATCH_ITEMS)) {
          await api.addEstimatedMeal({
            items: batch.map(({ estimateToken, grams }) => ({ estimateToken, grams })),
            date,
            mealTime: group.time,
          });
        }
      }
      setAudioPhase('idle');
      setAudioEstimate(null);
      setAudioRows([]);
      setAudioGrams([]);
      await loadDay(date);
    } catch (e) {
      setAudioError(e instanceof ApiError ? e.message : t('meals.audioError'));
    } finally {
      setAudioSaving(false);
    }
  }

  // Al elegir una foto: se muestra su vista previa y se descarta cualquier estimación anterior
  function onPhotoChange(event: SyntheticEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0] ?? null;
    // Se libera la vista previa anterior antes de crear la nueva
    if (photoPreviewRef.current) {
      URL.revokeObjectURL(photoPreviewRef.current);
      photoPreviewRef.current = null;
    }
    setPhotoFile(file);
    const preview = file ? URL.createObjectURL(file) : null;
    photoPreviewRef.current = preview;
    setPhotoPreview(preview);
    // Con una foto nueva se tira la estimación anterior
    setPhotoPhase('idle');
    setPhotoEstimate(null);
    setPhotoRows([]);
    setPhotoGrams([]);
    setPhotoError(null);
    // Se vacía el input para poder volver a elegir la misma foto
    event.currentTarget.value = '';
  }

  // Envía la foto elegida a la IA y muestra lo que ha entendido
  async function onEstimatePhoto() {
    if (!photoFile) return;
    setPhotoPhase('sending');
    setPhotoError(null);
    setPhotoEstimate(null);
    try {
      const estimate = await api.estimateMealPhoto(photoFile);
      setPhotoEstimate(estimate);
      setPhotoRows(estimate.items);
      setPhotoGrams(estimate.items.map((item) => String(item.grams)));
      setPhotoPhase('ready');
    } catch (e) {
      if (e instanceof ApiError && e.status === 422) {
        // La foto no se reconoce como comida: se puede probar con otra o apuntarla a mano
        setPhotoError(t('meals.photoNotUnderstood'));
      } else if (e instanceof ApiError && e.status === 503) {
        setPhotoError(t('meals.photoServiceDown'));
      } else {
        setPhotoError(e instanceof ApiError ? e.message : t('meals.photoError'));
      }
      setPhotoPhase('idle');
    }
  }

  // Tira la estimación por foto: no se guarda nada
  function onPhotoCancel() {
    setPhotoPhase('idle');
    setPhotoEstimate(null);
    setPhotoRows([]);
    setPhotoGrams([]);
    setPhotoError(null);
  }

  // Guarda la estimación por foto: una llamada por franja y, si una franja pasa de 8 items,
  // en tandas de 8 (el límite de la API). Después se recarga el día
  async function onSavePhotoEstimate() {
    if (!photoEstimate) return;
    const confirmedGrams = photoGrams.map(parseGrams);
    if (confirmedGrams.some((value) => value === null)) {
      setPhotoError(t('meals.gramsInvalid'));
      return;
    }
    setPhotoSaving(true);
    setPhotoError(null);
    try {
      const rows = photoRows.map((row, index) => ({ ...row, grams: confirmedGrams[index]! }));
      for (const group of groupAudioByMealTime(rows)) {
        for (const batch of chunkIntoBatches(group.items, MAX_BATCH_ITEMS)) {
          await api.addEstimatedMeal({
            items: batch.map(({ estimateToken, grams }) => ({ estimateToken, grams })),
            date,
            mealTime: group.time,
          });
        }
      }
      setPhotoPhase('idle');
      setPhotoEstimate(null);
      setPhotoRows([]);
      setPhotoGrams([]);
      await loadDay(date);
    } catch (e) {
      setPhotoError(e instanceof ApiError ? e.message : t('meals.photoError'));
    } finally {
      setPhotoSaving(false);
    }
  }

  return (
    <>
      <h1 className="display-lg">{t('meals.title')}</h1>
      <p className="muted">{t('meals.intro')}</p>

      <div className="field">
        <label htmlFor="meals-date">{t('meals.date')}</label>
        <input
          id="meals-date"
          type="date"
          required
          value={date}
          onChange={(e) => e.target.value && setDate(e.target.value)}
        />
      </div>

      <h2 className="display-sm section-title">{t('meals.add')}</h2>
      <form className="card profile" onSubmit={(event) => { event.preventDefault(); void onEstimate(); }}>
        <h3 className="display-sm">{t('meals.aiTitle')}</h3>
        <p className="muted">{t('meals.aiHint')}</p>
        <div className="field">
          <label htmlFor="meals-ai-description">{t('meals.aiDescription')}</label>
          <textarea
            id="meals-ai-description"
            value={aiDescription}
            maxLength={500}
            rows={3}
            onChange={(event) => { setAiDescription(event.target.value); setAiEstimate(null); }}
          />
        </div>
        <div className="meal-ai-actions">
          <button className="button button--secondary" type="submit" disabled={estimating || aiDescription.trim().length < 3}>
            {estimating ? t('meals.aiSearching') : t('meals.aiEstimate')}
          </button>
          {/* El micro va en el hueco de la derecha: graba y estima por audio */}
          <button
            type="button"
            className={`meal-ai-mic${audioPhase === 'recording' ? ' is-recording' : ''}`}
            onClick={() => (audioPhase === 'recording' ? onStopAndEstimate() : void onRecord())}
            disabled={audioPhase === 'sending'}
            aria-label={audioPhase === 'recording' ? t('meals.audioStopEstimate') : t('meals.audioRecord')}
            title={audioPhase === 'recording' ? t('meals.audioStopEstimate') : t('meals.audioRecord')}
          >
            <MicIcon />
          </button>
          {audioPhase === 'recording' && (
            <button type="button" className="button button--secondary button--small" onClick={onAudioCancel}>
              {t('common.cancel')}
            </button>
          )}
        </div>
        {audioPhase === 'recording' && (
          <p className="meal-ai-status" role="status"><span className="meal-audio__dot" aria-hidden="true" /> {t('meals.audioRecording')}</p>
        )}
        {audioPhase === 'sending' && <p className="meal-ai-status" role="status">{t('meals.audioSending')}</p>}
        {audioError && <p className="notice notice--error" role="alert">{audioError}</p>}
        {audioPhase === 'ready' && audioEstimate && (
          <div className="meal-audio__result" aria-live="polite">
            <blockquote className="meal-audio__transcription">
              <span className="meal-audio__label">{t('meals.audioTranscription')}</span>
              {audioEstimate.transcription}
            </blockquote>
            <p className="notice meal-audio__approx">{t('meals.audioApproximate')}</p>
            {/* Los items agrupados por la franja elegida, con los gramos y la comida editables */}
            {groupAudioByMealTime(audioRows).map((group) => {
              const groupCalories = group.items.reduce((sum, item) => {
                const index = audioRows.indexOf(item);
                const itemGrams = parseGrams(audioGrams[index] ?? '') ?? item.grams;
                return sum + mealCalories(item.food.caloriesPer100g, itemGrams);
              }, 0);
              return (
                <section key={group.time} className="meal-audio__group" aria-labelledby={`meals-audio-group-${group.time}`}>
                  <h4 id={`meals-audio-group-${group.time}`} className="display-sm">
                    {t(`meals.time.${group.time}`)} <span className="muted body-sm">· {t('meals.kcal', { n: groupCalories })}</span>
                  </h4>
                  <ul className="meal-audio__items">
                    {group.items.map((item) => {
                      const index = audioRows.indexOf(item);
                      const itemGrams = parseGrams(audioGrams[index] ?? '') ?? item.grams;
                      return (
                        <li key={item.estimateToken} className="meal-audio__item">
                          <div className="meal-audio__item-main">
                            <strong>{item.food.name}</strong>
                            <span className="muted body-sm">{mealCalories(item.food.caloriesPer100g, itemGrams)} kcal</span>
                          </div>
                          {item.source && (
                            <a className="meal-audio__source" href={item.source.url} target="_blank" rel="noreferrer">
                              {item.source.name} ({item.source.dataType})
                            </a>
                          )}
                          <div className="meal-audio__item-controls">
                            <label className="field field--inline">
                              <span>{t('meals.grams')}</span>
                              <input
                                type="text"
                                inputMode="decimal"
                                value={audioGrams[index] ?? ''}
                                onChange={(event) => { const value = event.target.value; setAudioGrams((previous) => previous.map((grams, itemIndex) => itemIndex === index ? value : grams)); }}
                              />
                            </label>
                            <label className="field field--inline">
                              <span>{t('meals.audioChangeMeal')}</span>
                              <select
                                value={item.mealTime}
                                onChange={(event) => { const changed = event.target.value as MealTime; setAudioRows((previous) => previous.map((row, itemIndex) => itemIndex === index ? { ...row, mealTime: changed } : row)); }}
                              >
                                {MEAL_TIMES.map((time) => <option key={time} value={time}>{t(`meals.time.${time}`)}</option>)}
                              </select>
                            </label>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              );
            })}
            <div className="meal-audio__totals">
              <strong>{t('meals.total')}: {t('meals.kcal', { n: audioRows.reduce((sum, item, index) => sum + mealCalories(item.food.caloriesPer100g, parseGrams(audioGrams[index] ?? '') ?? item.grams), 0) })}</strong>
            </div>
            <div className="meal-audio__actions">
              <button type="button" className="button button--primary" onClick={() => void onSaveAudioEstimate()} disabled={audioSaving}>
                {audioSaving ? t('meals.adding') : t('meals.aiSave')}
              </button>
              <button type="button" className="button button--secondary" onClick={onAudioCancel} disabled={audioSaving}>
                {t('common.cancel')}
              </button>
            </div>
          </div>
        )}
        {/* Estimación por foto: se elige una foto (en el móvil también se puede hacer) y la IA
            reconoce la comida; se puede revisar (gramos y franja de cada item) antes de guardar */}
        <div className="meal-photo">
          <h4 className="display-sm">{t('meals.photoTitle')}</h4>
          <input
            ref={photoInputRef}
            id="meals-photo"
            type="file"
            accept="image/*"
            className="meal-photo__input"
            onChange={onPhotoChange}
          />
          {photoPreview && <img className="meal-photo__preview" src={photoPreview} alt={t('meals.photoPreviewAlt')} />}
          <div className="meal-photo__actions">
            <button
              type="button"
              className="button button--secondary meal-photo__pick"
              onClick={() => photoInputRef.current?.click()}
              disabled={photoPhase === 'sending'}
            >
              <CameraIcon /> {t('meals.photoPick')}
            </button>
            <button
              type="button"
              className="button button--primary"
              onClick={() => void onEstimatePhoto()}
              disabled={!photoFile || photoPhase === 'sending'}
            >
              {photoPhase === 'sending' ? t('meals.photoSending') : t('meals.photoEstimate')}
            </button>
          </div>
          {photoError && <p className="notice notice--error" role="alert">{photoError}</p>}
          {photoPhase === 'ready' && photoEstimate && (
            <div className="meal-audio__result" aria-live="polite">
              <blockquote className="meal-audio__transcription">
                <span className="meal-audio__label">{t('meals.photoDescription')}</span>
                {photoEstimate.description}
              </blockquote>
              <p className="notice meal-audio__approx">{t('meals.photoApproximate')}</p>
              {/* Los items agrupados por la franja elegida, con los gramos y la comida editables */}
              {groupAudioByMealTime(photoRows).map((group) => {
                const groupCalories = group.items.reduce((sum, item) => {
                  const index = photoRows.indexOf(item);
                  const itemGrams = parseGrams(photoGrams[index] ?? '') ?? item.grams;
                  return sum + mealCalories(item.food.caloriesPer100g, itemGrams);
                }, 0);
                return (
                  <section key={group.time} className="meal-audio__group" aria-labelledby={`meals-photo-group-${group.time}`}>
                    <h4 id={`meals-photo-group-${group.time}`} className="display-sm">
                      {t(`meals.time.${group.time}`)} <span className="muted body-sm">· {t('meals.kcal', { n: groupCalories })}</span>
                    </h4>
                    <ul className="meal-audio__items">
                      {group.items.map((item) => {
                        const index = photoRows.indexOf(item);
                        const itemGrams = parseGrams(photoGrams[index] ?? '') ?? item.grams;
                        return (
                          <li key={item.estimateToken} className="meal-audio__item">
                            <div className="meal-audio__item-main">
                              <strong>{item.food.name}</strong>
                              <span className="muted body-sm">{mealCalories(item.food.caloriesPer100g, itemGrams)} kcal</span>
                            </div>
                            {item.source && (
                              <a className="meal-audio__source" href={item.source.url} target="_blank" rel="noreferrer">
                                {item.source.name} ({item.source.dataType})
                              </a>
                            )}
                            <div className="meal-audio__item-controls">
                              <label className="field field--inline">
                                <span>{t('meals.grams')}</span>
                                <input
                                  type="text"
                                  inputMode="decimal"
                                  value={photoGrams[index] ?? ''}
                                  onChange={(event) => { const value = event.target.value; setPhotoGrams((previous) => previous.map((grams, itemIndex) => itemIndex === index ? value : grams)); }}
                                />
                              </label>
                              <label className="field field--inline">
                                <span>{t('meals.photoChangeMeal')}</span>
                                <select
                                  value={item.mealTime}
                                  onChange={(event) => { const changed = event.target.value as MealTime; setPhotoRows((previous) => previous.map((row, itemIndex) => itemIndex === index ? { ...row, mealTime: changed } : row)); }}
                                >
                                  {MEAL_TIMES.map((time) => <option key={time} value={time}>{t(`meals.time.${time}`)}</option>)}
                                </select>
                              </label>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  </section>
                );
              })}
              <div className="meal-audio__totals">
                <strong>{t('meals.total')}: {t('meals.kcal', { n: photoRows.reduce((sum, item, index) => sum + mealCalories(item.food.caloriesPer100g, parseGrams(photoGrams[index] ?? '') ?? item.grams), 0) })}</strong>
              </div>
              <div className="meal-audio__actions">
                <button type="button" className="button button--primary" onClick={() => void onSavePhotoEstimate()} disabled={photoSaving}>
                  {photoSaving ? t('meals.adding') : t('meals.aiSave')}
                </button>
                <button type="button" className="button button--secondary" onClick={onPhotoCancel} disabled={photoSaving}>
                  {t('common.cancel')}
                </button>
              </div>
            </div>
          )}
        </div>
        {aiEstimate && (
          <div className="profile" aria-live="polite">
            <p><strong>{t('meals.aiSource')}</strong></p>
            <ul>
              {aiEstimate.items.map((item, index) => (
                <li key={item.estimateToken.slice(0, 20)}>
                  {item.food.name} · {parseGrams(aiGrams[index] ?? '') ?? item.grams} g · {Math.round(item.food.caloriesPer100g * (parseGrams(aiGrams[index] ?? '') ?? item.grams) / 100)} kcal
                  {' '}<a href={item.source.url} target="_blank" rel="noreferrer">{item.source.name} ({item.source.dataType})</a>
                  <label className="field">
                    {t('meals.grams')}
                    <input type="text" inputMode="decimal" value={aiGrams[index] ?? ''} onChange={(event) => { const value = event.target.value; setAiGrams((previous) => previous.map((grams, itemIndex) => itemIndex === index ? value : grams)); }} />
                  </label>
                </li>
              ))}
            </ul>
            <p><strong>{t('meals.total')}: {t('meals.kcal', { n: aiEstimate.items.reduce((sum, item, index) => sum + Math.round(item.food.caloriesPer100g * (parseGrams(aiGrams[index] ?? '') ?? item.grams) / 100), 0) })}</strong></p>
            <div className="field">
              <label htmlFor="meals-ai-time">{t('meals.time')}</label>
              <select id="meals-ai-time" value={mealTime} onChange={(e) => setMealTime(e.target.value as MealTime)}>
                {MEAL_TIMES.map((time) => <option key={time} value={time}>{t(`meals.time.${time}`)}</option>)}
              </select>
            </div>
            <button type="button" className="button button--primary" onClick={() => void onSaveEstimate()} disabled={busy}>
              {busy ? t('meals.adding') : t('meals.aiSave')}
            </button>
          </div>
        )}
        {formError && <p className="notice notice--error" role="alert">{formError}</p>}
      </form>

      {/* Estimación por audio: se graba con el micro, la IA transcribe y estima, y se puede
          revisar (gramos y franja de cada item) antes de guardar */}
      <p className="muted">{t('meals.aiOrCatalog')}</p>
      <div className="field">
        <label htmlFor="meals-search">{t('meals.search')}</label>
        <input
          id="meals-search"
          type="search"
          autoComplete="off"
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
      </div>
      {foodsError && (
        <p className="notice notice--error" role="alert">
          {foodsError}
        </p>
      )}
      {foods && foods.length === 0 && !foodsError && <p className="empty">{t('meals.noResults')}</p>}
      {foods && foods.length > 0 && (
        <ul className="cards meals__list">
          {foods.map((food) => (
            <li key={food._id} className="card card--row">
              <span>
                {food.name} <span className="muted body-sm">· {t('meals.per100', { n: food.caloriesPer100g })}</span>
              </span>
              <button
                type="button"
                className="button button--secondary button--small"
                aria-pressed={picked?._id === food._id}
                onClick={() => {
                  setPicked(food);
                  setFormError(null);
                }}
              >
                {t('meals.pick')}
              </button>
            </li>
          ))}
        </ul>
      )}

      {picked && (
        <form className="card profile" onSubmit={onAdd} noValidate>
          <h3 className="display-sm">{picked.name}</h3>
          <div className="field">
            <label htmlFor="meals-grams">{t('meals.grams')}</label>
            <input
              id="meals-grams"
              type="text"
              inputMode="decimal"
              autoComplete="off"
              autoFocus
              value={gramsText}
              onChange={(e) => setGramsText(e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="meals-time">{t('meals.time')}</label>
            <select id="meals-time" value={mealTime} onChange={(e) => setMealTime(e.target.value as MealTime)}>
              {MEAL_TIMES.map((time) => (
                <option key={time} value={time}>
                  {t(`meals.time.${time}`)}
                </option>
              ))}
            </select>
          </div>
          {grams !== null && (
            <p role="status">
              <strong>{t('meals.preview', { n: mealCalories(picked.caloriesPer100g, grams) })}</strong>
            </p>
          )}
          {formError && (
            <p className="notice notice--error" role="alert">
              {formError}
            </p>
          )}
          <button type="submit" className="button button--primary" disabled={busy}>
            {busy ? t('meals.adding') : t('meals.addButton')}
          </button>
        </form>
      )}

      <h2 className="display-sm section-title">{t('meals.day')}</h2>
      {error && (
        <p className="notice notice--error" role="alert">
          {error}
        </p>
      )}
      {!error && !current && <p className="muted">{t('common.loading')}</p>}
      {current && current.meals.length === 0 && <p className="empty">{t('meals.empty')}</p>}
      {current && current.meals.length > 0 && (
        <>
          {/* Las comidas del día, separadas por franja y con lo que suma cada una */}
          {groupByMealTime(current.meals).map((group) => (
            <section key={group.time} aria-labelledby={`meals-group-${group.time}`}>
              <h3 id={`meals-group-${group.time}`} className="display-sm section-title">
                {t(`meals.time.${group.time}`)} · {t('meals.kcal', { n: group.calories })}
              </h3>
              <ul className="cards meals__list">
                {group.meals.map((meal) => (
                  <li key={meal._id} className="card card--row">
                    <span>
                      {meal.food?.name ?? meal.foodName ?? ''} <span className="muted body-sm">· {t('meals.gramsShort', { n: meal.grams })}{meal.source ? ` · ${meal.source}` : ''}</span>
                      {mealMacrosText(meal) && <span className="muted body-sm"> · {mealMacrosText(meal)}</span>}
                    </span>
                    <span className="status">{t('meals.kcal', { n: meal.calories })}</span>
                    <button type="button" className="button button--secondary button--small" onClick={() => void onDelete(meal._id)}>
                      {t('meals.delete')}
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          ))}
          <p className="stat__value" aria-live="polite">
            {t('meals.total')}: {t('meals.kcal', { n: current.totalCalories })}
          </p>
        </>
      )}
      {/* Proteína, hidratos y grasas del día: los gramos y una barra con su parte del total.
         Un día sin comidas sale a 0 g, y las comidas sin macros no inventan valores. */}
      {current && (
        <section className="meals__macros" aria-labelledby="meals-macros">
          <h3 id="meals-macros" className="display-sm section-title">
            {t('meals.macros')}
          </h3>
          {macroRows.map(({ key, label }) => (
            <div key={key} className={`macro macro--${key}`}>
              <span className="macro__label">{t(label)}</span>
              <span className="macro__grams">{macroGrams(macros[key])}</span>
              <span className="macro__bar" aria-hidden="true">
                <span className="macro__fill" style={{ width: `${macroShare(macros[key], macros)}%` }} />
              </span>
            </div>
          ))}
        </section>
      )}
      {/* Cuánto falta para el objetivo, o cuánto se ha pasado. Sin objetivo, un aviso con enlace al perfil */}
      {current && goal !== null && (
        <p role="status">
          <strong>{t(status.kind === 'left' ? 'meals.goalLeft' : 'meals.goalOver', { n: status.n })}</strong>
        </p>
      )}
      {current && goal === null && (
        <p className="body-sm muted">
          {t('meals.noGoal')} <Link to="/perfil">{t('progress.noWeightLink')}</Link>
        </p>
      )}
    </>
  );
}
