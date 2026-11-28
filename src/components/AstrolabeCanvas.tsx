import { useMemo, useRef, useState, type PointerEvent } from 'react';
import { atan2, norm180 } from '../astro/math';
import { viewBoxAttr, type Rotation, type Scene } from '../drawing/scene';
import { starLabelsSvg } from '../drawing/starLabels';
import { rotate } from '../drawing/svg';

interface Props {
  scene: Scene;
  rotation: Rotation;
  ariaLabel: string;
  /** What a drag turns, or null when dragging is disabled. */
  dragTarget: 'rete' | 'rule' | null;
  onRotate: (target: 'rete' | 'rule', delta: number) => void;
}

/**
 * Renders a scene. The static artwork is injected as pre-built SVG markup;
 * only the rotation transforms change while dragging.
 */
export function AstrolabeCanvas({ scene, rotation, ariaLabel, dragTarget, onRotate }: Props) {
  const svgRef = useRef<SVGSVGElement>(null);
  const lastAngle = useRef<number | null>(null);
  const [dragging, setDragging] = useState(false);

  const uprightLabels = useMemo(
    () => (scene.uprightStars ? starLabelsSvg(scene.uprightStars, rotation.rete) : null),
    [scene.uprightStars, rotation.rete],
  );

  /** Angle of the pointer around the drawing centre, clockwise from the top. */
  const angleAt = (e: PointerEvent): number | null => {
    const svg = svgRef.current;
    const ctm = svg?.getScreenCTM();
    if (!svg || !ctm) return null;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(ctm.inverse());
    return atan2(p.x, -p.y);
  };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (!dragTarget) return;
    lastAngle.current = angleAt(e);
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    e.preventDefault();
  };

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!dragging || !dragTarget || lastAngle.current === null) return;
    const a = angleAt(e);
    if (a === null) return;
    const delta = norm180(a - lastAngle.current);
    lastAngle.current = a;
    onRotate(dragTarget, delta);
  };

  const endDrag = () => {
    lastAngle.current = null;
    setDragging(false);
  };

  const className = ['canvas', dragTarget ? 'draggable' : '', dragging ? 'dragging' : ''].filter(Boolean).join(' ');

  return (
    <div
      className={className}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
    >
      <svg ref={svgRef} xmlns="http://www.w3.org/2000/svg" viewBox={viewBoxAttr} role="img" aria-label={ariaLabel}>
        <style>{scene.style}</style>
        <defs dangerouslySetInnerHTML={{ __html: scene.defs }} />
        <g dangerouslySetInnerHTML={{ __html: scene.base }} />
        {scene.rete !== null && (
          <g id="rete" transform={rotate(rotation.rete)} dangerouslySetInnerHTML={{ __html: scene.rete }} />
        )}
        {uprightLabels !== null && <g id="reteLabels" dangerouslySetInnerHTML={{ __html: uprightLabels }} />}
        {scene.rule !== null && (
          <g id="rule" transform={rotate(rotation.rule)} dangerouslySetInnerHTML={{ __html: scene.rule }} />
        )}
      </svg>
    </div>
  );
}
