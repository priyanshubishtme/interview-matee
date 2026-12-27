import React from 'react';

// Original pixel workstation. Keep paths on whole grid units for a crisp scale.
export default function PixelDesk() {
  return (
    <svg className="pixel-desk" viewBox="0 0 144 92" shapeRendering="crispEdges" aria-hidden="true">
      <defs>
        <pattern id="desk-grid" width="9" height="9" patternUnits="userSpaceOnUse">
          <path d="M0 9V0H9" fill="none" stroke="#b597ff" strokeOpacity=".1" strokeWidth=".6" />
        </pattern>
      </defs>
      <path fill="url(#desk-grid)" d="M0 0h144v92H0z" />
      <path fill="#9b7cde" d="M7 77h137v2H7zM13 81h29v1H13zM106 82h38v1h-38z" />
      <path fill="#493b69" d="M35 79h95v2H35zM106 85h23v1h-23z" />
      <path fill="#69538f" d="M74 62h11v11H74zM65 72h30v4H65z" />
      <path fill="#d1b0ff" d="M72 62h8v11h-8zM62 73h29v2H62z" />
      <path fill="#9375bd" d="M43 18h66v2h3v3h2v38h-2v3h-3v2H43z" />
      <path fill="#d9b8ff" d="M42 18h62v2h3v2h2v40h-2v2H40v-2h-2V22h2v-2h2z" />
      <path fill="#7965a5" d="M38 58h71v4h-2v2H40v-2h-2z" />
      <path fill="#211933" d="M42 23h63v34H42z" />
      <path fill="#130f27" d="M44 25h59v30H44z" />
      <path fill="#e1f534" d="M96 60h6v2h-6z" />
      <g fill="#e1f534" className="desk-sound">
        {[5, 10, 17, 9, 22, 14, 7, 12, 6].map((h, i) => (
          <path
            key={i}
            style={{ animationDelay: -i * 0.17 + 's' }}
            d={'M' + (52 + i * 5) + ' ' + (40 - Math.floor(h / 2)) + 'h3v' + h + 'h-3z'}
          />
        ))}
      </g>
      <path fill="#9074bc" d="M43 73h18v-2h26v2h8v4H40v-2h3z" />
      <path fill="#e7d3ff" d="M45 72h44v2H45zM40 75h55v1H40z" />
      <path fill="#caa3f3" d="M104 65h13v2h4v7h-4v3h-13z" />
      <path fill="#3d2c54" d="M117 69h2v3h-2zM104 65h11v2h-11z" />
      <path fill="#eaff72" d="M104 68h2v7h-2z" />
      <path fill="#bb92f9" d="M16 65h16v4h-2v8H18v-8h-2z" />
      <path fill="#604589" d="M16 68h16v2H16zM27 70h3v7h-3z" />
      <path fill="#8fba35" d="M22 65V50h2v8h4v-6h4v-3h4v8h-3v3h-5v3h-2v2z" />
      <path fill="#d5ee4d" d="M23 64h-3v-4h-5v-3h-3v-7h5v2h3v5h3zM22 55v-6h-2v-6h5v3h2v7h-2v2z" />
      <path
        fill="#ebff84"
        d="M23 21h2v4h4v2h-4v4h-2v-4h-4v-2h4zM126 40h2v3h3v2h-3v3h-2v-3h-3v-2h3z"
      />
      <path
        fill="#d4adff"
        d="M122 12h2v3h3v2h-3v3h-2v-3h-3v-2h3zM54 9h2v2h-2zM10 38h2v2h-2zM131 28h2v2h-2z"
      />
    </svg>
  );
}
