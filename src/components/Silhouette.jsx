import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppContext } from '../context/AppContext';
import './Silhouette.css';

const HAIR_PATH = `
  M 276 186
  L 274 158
  C 274 140, 279 126, 290 118
  C 301 110, 319 108, 336 111
  C 350 114, 360 123, 364 138
  C 367 151, 366 168, 364 186
  C 361 168, 358 153, 351 146
  C 343 139, 330 144, 316 144
  C 302 144, 292 140, 286 147
  C 280 155, 278 170, 276 186
  Z
`;

const Silhouette = () => {
  const navigate = useNavigate();
  const { t } = useAppContext();
  const [hoveredPart, setHoveredPart] = useState(null);

  const parts = [
    {
      id: 'hair',
      title: t.silhouette.hair.title,
      subitems: t.silhouette.hair.subitems,
      link: '/hair',
      start: { x: 356, y: 126 },
      mid: { x: 382, y: 81 },
      end: { x: 540, y: 81 },
      align: 'start',
    },
    {
      id: 'face',
      title: t.silhouette.face.title,
      subitems: t.silhouette.face.subitems,
      link: '/face',
      start: { x: 277, y: 204 },
      mid: { x: 247, y: 152 },
      end: { x: 70, y: 152 },
      align: 'end',
    },
    {
      id: 'body',
      title: t.silhouette.body.title,
      subitems: t.silhouette.body.subitems,
      link: '/body',
      start: { x: 432, y: 384 },
      mid: { x: 462, y: 332 },
      end: { x: 604, y: 332 },
      align: 'start',
    },
  ];

  const isDimmed = (id) => hoveredPart !== null && hoveredPart !== id;

  return (
    <div className="silhouette-wrapper">
      <div className="silhouette-figure">
        <svg
          viewBox="0 0 640 650"
          className="silhouette-svg"
          preserveAspectRatio="xMidYMid meet"
          role="img"
          aria-label={t.silhouette.ariaLabel}
        >
          <defs>
            <linearGradient id="bustFadeMaskGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="white" stopOpacity="1" />
              <stop offset="76%" stopColor="white" stopOpacity="1" />
              <stop offset="97%" stopColor="white" stopOpacity="0" />
            </linearGradient>
            <mask id="bustFadeMask">
              <rect x="0" y="0" width="640" height="650" fill="url(#bustFadeMaskGrad)" />
            </mask>

            <linearGradient id="sculptureFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="currentColor" stopOpacity="0.09" />
              <stop offset="55%" stopColor="currentColor" stopOpacity="0.045" />
              <stop offset="100%" stopColor="currentColor" stopOpacity="0.01" />
            </linearGradient>
          </defs>

          {/* ── Atelier Architectural Background Guides ── */}
          <g className="atelier-guides" aria-hidden="true">
            <circle cx="320" cy="318" r="215" className="guide-ring" />
            <circle cx="320" cy="318" r="168" className="guide-ring guide-ring-inner" />
            <line x1="320" y1="54" x2="320" y2="604" className="guide-axis" />
            <line x1="175" y1="358" x2="465" y2="358" className="guide-cross" />
          </g>

          <g mask="url(#bustFadeMask)">
            {/* ── 1. BODY ── */}
            <g
              className={`body-part ${hoveredPart === 'body' ? 'hovered' : ''} ${isDimmed('body') ? 'dimmed' : ''}`}
              onClick={() => navigate('/body')}
              onMouseEnter={() => setHoveredPart('body')}
              onMouseLeave={() => setHoveredPart(null)}
            >
              <path
                className="part-surface"
                d="
                  M 294 252
                  C 295 282, 292 302, 278 314
                  C 256 330, 214 342, 188 358
                  C 164 374, 156 404, 152 448
                  L 146 595
                  L 202 595
                  L 208 456
                  C 210 434, 213 422, 218 416
                  C 224 468, 232 528, 238 595
                  L 402 595
                  C 408 528, 416 468, 422 416
                  C 427 422, 430 434, 432 456
                  L 438 595
                  L 494 595
                  L 488 448
                  C 484 404, 476 374, 452 358
                  C 426 342, 384 330, 362 314
                  C 348 302, 345 282, 346 252
                  Z
                "
              />
              <g className="part-details">
                <path d="M 296 276 Q 306 312 316 334" />
                <path d="M 344 276 Q 334 312 324 334" />
                <path d="M 314 336 Q 272 344 218 354" />
                <path d="M 326 336 Q 368 344 422 354" />
                <path d="M 222 394 C 252 422, 294 422, 316 408" />
                <path d="M 418 394 C 388 422, 346 422, 324 408" />
                <path d="M 218 354 C 198 372, 192 400, 198 428" />
                <path d="M 422 354 C 442 372, 448 400, 442 428" />
                <path d="M 320 342 L 320 555" className="detail-subtle" />
                <path d="M 248 456 Q 262 504 268 552" className="detail-subtle" />
                <path d="M 392 456 Q 378 504 372 552" className="detail-subtle" />
              </g>
            </g>

            {/* ── 2. FACE ── */}
            <g
              className={`body-part ${hoveredPart === 'face' ? 'hovered' : ''} ${isDimmed('face') ? 'dimmed' : ''}`}
              onClick={() => navigate('/face')}
              onMouseEnter={() => setHoveredPart('face')}
              onMouseLeave={() => setHoveredPart(null)}
            >
              <path
                className="part-backdrop"
                d="
                  M 277 170
                  C 275 192, 276 218, 282 238
                  C 288 254, 302 268, 314 273
                  C 318 275, 322 275, 326 273
                  C 338 268, 352 254, 358 238
                  C 364 218, 365 192, 363 170
                  C 361 142, 344 128, 320 128
                  C 296 128, 279 142, 277 170
                  Z
                "
              />
              <path
                className="part-surface"
                d="
                  M 277 170
                  C 275 192, 276 218, 282 238
                  C 288 254, 302 268, 314 273
                  C 318 275, 322 275, 326 273
                  C 338 268, 352 254, 358 238
                  C 364 218, 365 192, 363 170
                  C 361 142, 344 128, 320 128
                  C 296 128, 279 142, 277 170
                  Z
                "
              />
              <g className="part-details">
                <path d="M 276 190 C 269 192, 269 216, 278 222" />
                <path d="M 364 190 C 371 192, 371 216, 362 222" />
                <path d="M 292 184 Q 306 179 318 184" className="detail-subtle" />
                <path d="M 348 184 Q 334 179 322 184" className="detail-subtle" />
                <path d="M 320 184 L 320 220" className="detail-subtle" />
                <path d="M 314 222 Q 320 225 326 222" className="detail-subtle" />
                <path d="M 284 212 Q 294 226 302 240" className="detail-subtle" />
                <path d="M 356 212 Q 346 226 338 240" className="detail-subtle" />
                <path d="M 309 244 Q 320 247 331 244" className="detail-subtle" />
              </g>
            </g>

            {/* ── 3. HAIR (Close-Tailored Sculpted Cut) ── */}
            <g
              className={`body-part ${hoveredPart === 'hair' ? 'hovered' : ''} ${isDimmed('hair') ? 'dimmed' : ''}`}
              onClick={() => navigate('/hair')}
              onMouseEnter={() => setHoveredPart('hair')}
              onMouseLeave={() => setHoveredPart(null)}
            >
              <path className="part-backdrop" d={HAIR_PATH} />
              <path className="part-surface" d={HAIR_PATH} />
              <g className="part-details">
                <path d="M 286 135 Q 319 124 352 135" />
                <path d="M 296 123 Q 324 115 347 124" className="detail-subtle" />
              </g>
            </g>
          </g>

          {/* ── Animated Editorial Callout Lines & Labels ── */}
          {parts.map((part) => {
            const active = hoveredPart === part.id;
            return (
              <g key={part.id} className="callout-group" aria-hidden="true">
                <circle
                  cx={part.start.x}
                  cy={part.start.y}
                  r={active ? 3.5 : 0}
                  className={`callout-dot ${active ? 'active' : ''}`}
                />
                <path
                  d={`M ${part.start.x} ${part.start.y} L ${part.mid.x} ${part.mid.y} L ${part.end.x} ${part.end.y}`}
                  className={`animated-line ${active ? 'active' : ''}`}
                />
                <text
                  x={part.align === 'end' ? part.mid.x - 10 : part.mid.x + 10}
                  y={part.mid.y - 10}
                  className={`animated-title ${active ? 'active' : ''}`}
                  style={{ transitionDelay: active ? '0.28s' : '0s' }}
                  textAnchor={part.align === 'end' ? 'end' : 'start'}
                >
                  {part.title}
                </text>
                {part.subitems.map((sub, idx) => (
                  <text
                    key={idx}
                    x={part.align === 'end' ? part.mid.x - 10 : part.mid.x + 10}
                    y={part.mid.y + 18 + idx * 17}
                    className={`animated-subtext ${active ? 'active' : ''}`}
                    style={{ transitionDelay: active ? `${0.46 + idx * 0.14}s` : '0s' }}
                    textAnchor={part.align === 'end' ? 'end' : 'start'}
                  >
                    {part.align === 'end' ? `${sub} ·` : `· ${sub}`}
                  </text>
                ))}
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
};

export default Silhouette;
