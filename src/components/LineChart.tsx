import { useEffect, useId, useRef, useState } from 'react';
import type { PointerEvent } from 'react';
import { linePath, nearestIndex, niceTicks, spreadLabels } from './lineChartMath';

// Un punto de la gráfica: su sitio en el eje horizontal (una fecha, en milisegundos), su valor, y los
// textos que enseña el tooltip. Los puntos llegan ordenados de más antiguo a más nuevo.
export interface ChartPoint {
  x: number;
  y: number;
  // La fecha ya formateada, para el eje y el tooltip
  dateLabel: string;
  // Una línea más para el tooltip, por ejemplo "3 series"
  detail?: string;
}

interface LineChartProps {
  points: ChartPoint[];
  // Cómo se escribe un valor (con su unidad), en el eje, en las etiquetas y en el tooltip
  formatValue: (value: number) => string;
  // Lo que describe la gráfica para un lector de pantalla
  ariaLabel: string;
}

// Medidas del dibujo. El ancho es el del contenedor, para que 1 unidad del dibujo sea 1 píxel y el texto
// de los ejes mida siempre lo mismo, en un móvil y en una pantalla grande
const MIN_WIDTH = 200;
const HEIGHT = 280;
const MARGIN = { top: 24, right: 24, bottom: 32, left: 56 };

// Gráfica de una línea: la evolución de un valor entrenamiento a entrenamiento.
// Línea de 2 px, marcadores de 8 px con un anillo del color de la superficie, rejilla fina y apagada, sin
// leyenda (una sola serie: el título de quien la usa ya dice qué es), y solo se escribe el valor del récord
// y del último punto. El resto se lee en el eje, en el tooltip y en la tabla que ofrece el panel.
// Con el ratón, una línea vertical sigue al puntero y salta al punto más cercano; con el teclado se llega
// a cada punto con Tab y se enseña lo mismo.
export function LineChart({ points, formatValue, ariaLabel }: LineChartProps) {
  const titleId = useId();
  const container = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(640);
  const [active, setActive] = useState<number | null>(null);
  // Sin puntos no se dibuja nada (ni existe el contenedor que medir)
  const empty = points.length === 0;

  // Mide el ancho disponible y lo vuelve a medir si cambia la ventana
  useEffect(() => {
    const element = container.current;
    if (!element) return;

    const measure = () => setWidth(Math.max(MIN_WIDTH, Math.round(element.getBoundingClientRect().width)));
    measure();

    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [empty]);

  if (empty) return null;

  const values = points.map((point) => point.y);
  const { ticks, min: yMin, max: yMax } = niceTicks(Math.min(...values), Math.max(...values));

  const xMin = points[0].x;
  const xMax = points[points.length - 1].x;
  const plotWidth = width - MARGIN.left - MARGIN.right;
  const plotHeight = HEIGHT - MARGIN.top - MARGIN.bottom;

  // Con un solo punto (o todos el mismo día) se centra
  const toX = (x: number) => MARGIN.left + (xMax === xMin ? plotWidth / 2 : ((x - xMin) / (xMax - xMin)) * plotWidth);
  const toY = (y: number) => MARGIN.top + plotHeight - ((y - yMin) / (yMax - yMin)) * plotHeight;

  const placed = points.map((point) => ({ ...point, px: toX(point.x), py: toY(point.y) }));

  // Los valores que se escriben en la gráfica: el más alto (el récord) y el último
  const maxIndex = values.indexOf(Math.max(...values));
  const lastIndex = points.length - 1;
  const labelled = new Set([maxIndex, lastIndex]);
  // Si los dos están casi encima, solo se escribe el del récord para que no se pisen
  if (maxIndex !== lastIndex && Math.abs(placed[maxIndex].px - placed[lastIndex].px) < 56) labelled.delete(lastIndex);

  // Las fechas del eje horizontal: las que caben sin pisarse (una fecha mide unos 75 px y los extremos van alineados hacia dentro)
  const dateTicks = spreadLabels(placed.map((point) => point.px), 120);

  function onPointerMove(event: PointerEvent<SVGSVGElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    // De píxeles de pantalla a coordenadas del dibujo
    const x = ((event.clientX - rect.left) / rect.width) * width;
    setActive(nearestIndex(placed.map((point) => point.px), x));
  }

  const current = active === null ? null : placed[active];

  return (
    <div className="chart" ref={container}>
      <svg
        viewBox={`0 0 ${width} ${HEIGHT}`}
        role="img"
        aria-labelledby={titleId}
        onPointerMove={onPointerMove}
        onPointerLeave={() => setActive(null)}
      >
        <title id={titleId}>{ariaLabel}</title>

        {/* Rejilla y eje vertical: hairline apagado, con el valor de cada marca */}
        {ticks.map((tick) => (
          <g key={tick}>
            <line className="chart__grid" x1={MARGIN.left} x2={width - MARGIN.right} y1={toY(tick)} y2={toY(tick)} />
            <text className="chart__axis" x={MARGIN.left - 8} y={toY(tick)} textAnchor="end" dominantBaseline="middle">
              {formatValue(tick)}
            </text>
          </g>
        ))}

        {/* Eje horizontal: fechas */}
        {dateTicks.map((index) => (
          <text
            key={index}
            className="chart__axis"
            x={placed[index].px}
            y={HEIGHT - 8}
            textAnchor={index === 0 && points.length > 1 ? 'start' : index === lastIndex && points.length > 1 ? 'end' : 'middle'}
          >
            {placed[index].dateLabel}
          </text>
        ))}

        {/* La línea de la evolución */}
        {points.length > 1 && <path className="chart__line" d={linePath(placed.map((point) => ({ x: point.px, y: point.py })))} />}

        {/* Línea vertical del punto que se está mirando */}
        {current && <line className="chart__cursor" x1={current.px} x2={current.px} y1={MARGIN.top} y2={MARGIN.top + plotHeight} />}

        {/* Marcadores, con una zona de ratón y de teclado más grande que el punto */}
        {placed.map((point, index) => (
          <g key={`${point.x}-${index}`}>
            <circle className="chart__dot" cx={point.px} cy={point.py} r={index === active ? 6 : 4} />
            <circle
              className="chart__hit"
              cx={point.px}
              cy={point.py}
              r={14}
              tabIndex={0}
              role="img"
              aria-label={`${point.dateLabel}: ${formatValue(point.y)}${point.detail ? `, ${point.detail}` : ''}`}
              onFocus={() => setActive(index)}
              onBlur={() => setActive(null)}
            />
          </g>
        ))}

        {/* Los valores que se escriben: el récord y el último */}
        {[...labelled].map((index) => (
          <text key={index} className="chart__value" x={placed[index].px} y={placed[index].py - 12} textAnchor="middle">
            {formatValue(placed[index].y)}
          </text>
        ))}
      </svg>

      {/* Tooltip: el valor primero y la fecha después. Se coloca con porcentajes para que siga el tamaño del dibujo */}
      {current && (
        <div
          className={`chart__tooltip${current.px > width * 0.65 ? ' chart__tooltip--left' : ''}`}
          style={{ left: `${(current.px / width) * 100}%`, top: `${(current.py / HEIGHT) * 100}%` }}
          role="status"
        >
          <strong>{formatValue(current.y)}</strong>
          <span>{current.dateLabel}</span>
          {current.detail && <span>{current.detail}</span>}
        </div>
      )}
    </div>
  );
}
