import { useId } from 'react';
import type { KeyboardEvent } from 'react';
import backSvg from '../assets/body/body-back.svg?raw';
import frontSvg from '../assets/body/body-front.svg?raw';
import { useI18n } from '../i18n';
import type { ExerciseCategory } from '../types';
import { BODY_MUSCLES, parseBodyShapes } from './bodyFigure';
import type { BodyPart, BodyShapes, BodyTone, MuscleId } from './bodyFigure';

// Los dos SVG se leen una sola vez, al cargar el módulo (son los mismos dibujos que la app)
const SHAPES: Record<'front' | 'back', BodyShapes> = {
  front: parseBodyShapes(frontSvg),
  back: parseBodyShapes(backSvg),
};

// La mitad derecha es la izquierda en espejo
const MIRROR = 'translate(200 0) scale(-1 1)';

interface BodyMusclesProps {
  // El tono de cada grupo. Los grupos que no salen se ven en gris
  tones: Partial<Record<ExerciseCategory, BodyTone>>;
  // Los músculos marcados con un contorno (el que se ha pulsado, o todos los de un grupo)
  selected?: readonly MuscleId[];
  // Al pulsar un músculo (con el ratón, el dedo o el teclado)
  onSelect: (id: MuscleId) => void;
  // El texto que lee un lector de pantalla en cada músculo, por ejemplo "Cuádriceps (Piernas): 9 series"
  describe: (id: MuscleId) => string;
  // Qué enseña la figura, para un lector de pantalla
  label: string;
}

// La figura del cuerpo, de frente y de espalda una al lado de la otra (también en el móvil: cada una a la mitad
// del ancho), con cada músculo pintado según el tono de su grupo. Es reutilizable: quien la usa decide los tonos
// y qué pasa al pulsar un músculo. Se dibuja en SVG, así que no pierde calidad a ningún tamaño.
// Cada músculo es un botón: se llega con Tab y se pulsa con Intro o Espacio.
export function BodyMuscles({ tones, selected = [], onSelect, describe, label }: BodyMusclesProps) {
  const { t } = useI18n();

  return (
    <div className="body-figure" role="group" aria-label={label}>
      {(['front', 'back'] as const).map((view) => (
        <figure key={view} className="body-figure__side">
          <BodySide
            shapes={SHAPES[view]}
            label={t(view === 'front' ? 'body.front' : 'body.back')}
            tones={tones}
            selected={selected}
            onSelect={onSelect}
            describe={describe}
          />
          <figcaption className="body-figure__caption" aria-hidden="true">
            {t(view === 'front' ? 'body.front' : 'body.back')}
          </figcaption>
        </figure>
      ))}
    </div>
  );
}

interface BodySideProps extends Omit<BodyMusclesProps, 'label'> {
  shapes: BodyShapes;
  label: string;
  selected: readonly MuscleId[];
}

// Un lado de la figura (frente o espalda)
function BodySide({ shapes, label, tones, selected, onSelect, describe }: BodySideProps) {
  // El degradado del relieve necesita un id único en la página (hay varias figuras a la vez)
  const volumeId = `body-volume-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const volume = `url(#${volumeId})`;

  function onKeyDown(event: KeyboardEvent, id: MuscleId) {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onSelect(id);
    }
  }

  const paths = (parts: BodyPart[], className: string, fill?: string) =>
    parts.map((part, index) => (
      <path key={index} className={className} d={part.d} transform={part.mirrored ? MIRROR : undefined} fill={fill} />
    ));

  return (
    <svg className="body-figure__svg" viewBox="0 0 200 430" role="group" aria-label={label}>
      <defs>
        {/* Relieve: brillo arriba a la izquierda y sombra abajo, encima del color de cada pieza */}
        <radialGradient id={volumeId} cx="0.38" cy="0.28" r="0.85">
          <stop className="body-figure__light" offset="0" />
          <stop className="body-figure__light body-figure__light--clear" offset="0.45" />
          <stop className="body-figure__shade" offset="1" />
        </radialGradient>
      </defs>

      <g aria-hidden="true" className="body-figure__base">
        {paths(shapes.silhouette, 'body-figure__silhouette')}
        {paths(shapes.edge, 'body-figure__edge')}
        {paths(shapes.skin, 'body-figure__skin')}
        {paths(shapes.skin, 'body-figure__volume', volume)}
      </g>

      {shapes.muscles.map(({ id, parts }) => {
        const tone = tones[BODY_MUSCLES[id]];
        const isSelected = selected.includes(id);
        return (
          <g
            key={id}
            className={`body-muscle tone--${tone ?? 'none'}${isSelected ? ' is-selected' : ''}`}
            role="button"
            tabIndex={0}
            aria-label={describe(id)}
            aria-pressed={isSelected}
            onClick={() => onSelect(id)}
            onKeyDown={(event) => onKeyDown(event, id)}
          >
            {paths(parts, 'body-muscle__fill')}
            {paths(parts, 'body-muscle__volume', volume)}
          </g>
        );
      })}

      {/* El contorno de lo seleccionado va encima de todos los músculos, para que no lo tape ninguno */}
      <g aria-hidden="true" className="body-figure__overlay">
        {shapes.muscles
          .filter(({ id }) => selected.includes(id))
          .map(({ id, parts }) => (
            <g key={id}>{paths(parts, 'body-figure__selection')}</g>
          ))}
        {paths(shapes.detail, 'body-figure__detail')}
      </g>
    </svg>
  );
}

// Un cuadrado del color de un tono, para la leyenda y las listas
export function ToneSwatch({ tone }: { tone?: BodyTone }) {
  return <span className={`swatch tone--${tone ?? 'none'}`} aria-hidden="true" />;
}
