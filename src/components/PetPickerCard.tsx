import { useCallback, useEffect, useMemo, useState } from 'react';
import { api, ApiError } from '../api/client';
import { useI18n } from '../i18n';
import { filterPets, petIcon } from '../pages/petCatalog';
import type { PetFilter } from '../pages/petCatalog';
import type { PetSpecies } from '../types';
import './PetPickerCard.css';

const FILTERS: PetFilter[] = ['all', 'masculino', 'mono'];

// Tarjeta para elegir la mascota del usuario desde Perfil (GET /pets, GET y PUT /users/me/pet)
export function PetPickerCard() {
  const { t } = useI18n();
  const [catalog, setCatalog] = useState<PetSpecies[] | null>(null);
  const [selected, setSelected] = useState<PetSpecies | null>(null);
  const [filter, setFilter] = useState<PetFilter>('all');
  const [savingId, setSavingId] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);

  const load = useCallback(() => {
    Promise.all([api.pets(), api.myPet()])
      .then(([{ pets }, { pet }]) => {
        setCatalog(pets);
        setSelected(pet);
        setLoadError(null);
      })
      .catch((e) => setLoadError(e instanceof ApiError ? e.message : t('errors.petLoad')));
  }, [t]);

  useEffect(() => {
    load();
  }, [load]);

  const visible = useMemo(() => (catalog ? filterPets(catalog, filter) : []), [catalog, filter]);

  function choose(species: PetSpecies) {
    setSavingId(species.id);
    setNotice(null);
    api
      .chooseMyPet(species.id)
      .then(({ pet }) => {
        setSelected(pet);
        setNotice({ kind: 'ok', text: t('petPicker.saved', { name: pet.name }) });
      })
      .catch((e) => {
        setNotice({ kind: 'error', text: e instanceof ApiError ? e.message : t('errors.petSave') });
      })
      .finally(() => setSavingId(null));
  }

  return (
    <section className="card profile" aria-labelledby="pet-picker-title">
      <h2 id="pet-picker-title" className="display-sm">
        {t('petPicker.title')}
      </h2>

      {loadError && (
        <p className="notice notice--error" role="alert">
          {loadError}
        </p>
      )}
      {!loadError && !catalog && <p className="muted">{t('common.loading')}</p>}

      {catalog && (
        <>
          {selected ? (
            <p className="pet-picker__current">
              <span className="pet-picker__icon" aria-hidden="true">
                {petIcon(selected.id)}
              </span>
              <span>{t('petPicker.current', { name: selected.name })}</span>
            </p>
          ) : (
            <p className="muted">{t('petPicker.none')}</p>
          )}

          <div className="pet-picker__filters" role="group" aria-label={t('petPicker.filterLabel')}>
            {FILTERS.map((item) => (
              <button
                key={item}
                type="button"
                className="button button--secondary button--small"
                aria-pressed={filter === item}
                onClick={() => setFilter(item)}
              >
                {t(`petPicker.filter.${item}`)}
              </button>
            ))}
          </div>

          <div className="pet-picker__grid">
            {visible.map((species) => {
              const isSelected = selected?.id === species.id;
              return (
                <button
                  key={species.id}
                  type="button"
                  className="button button--secondary pet-picker__item"
                  aria-pressed={isSelected}
                  disabled={savingId !== null}
                  onClick={() => choose(species)}
                >
                  <span className="pet-picker__icon" aria-hidden="true">
                    {petIcon(species.id)}
                  </span>
                  <span>{species.name}</span>
                </button>
              );
            })}
          </div>

          {notice && (
            <p
              className={notice.kind === 'ok' ? 'notice notice--ok' : 'notice notice--error'}
              role={notice.kind === 'ok' ? 'status' : 'alert'}
            >
              {notice.text}
            </p>
          )}
        </>
      )}
    </section>
  );
}
