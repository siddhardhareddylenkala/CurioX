export function ConceptArt() {
  return (
    <svg
      className="concept-art"
      viewBox="0 0 480 280"
      role="img"
      aria-label="Connected ideas: an atom, a mathematical function, and a book around a central spark"
    >
      <defs>
        <pattern id="idea-grid" width="28" height="28" patternUnits="userSpaceOnUse">
          <circle cx="1" cy="1" r="1" className="art-grid" />
        </pattern>
      </defs>
      <rect width="480" height="280" fill="url(#idea-grid)" />
      <g className="art-lines" fill="none">
        <path d="M110 76 Q190 40 245 140 T398 206" />
        <path d="M110 76 Q90 174 138 207 L245 140 L370 66" />
        <path d="M138 207 Q270 268 398 206 L370 66" />
        <ellipse cx="245" cy="140" rx="113" ry="82" strokeDasharray="3 8" />
      </g>
      <g className="art-node">
        <rect x="75" y="42" width="70" height="70" rx="8" />
        <ellipse cx="110" cy="77" rx="24" ry="9" className="art-cyan" fill="none" />
        <ellipse
          cx="110"
          cy="77"
          rx="24"
          ry="9"
          transform="rotate(60 110 77)"
          className="art-cyan"
          fill="none"
        />
        <ellipse
          cx="110"
          cy="77"
          rx="24"
          ry="9"
          transform="rotate(120 110 77)"
          className="art-cyan"
          fill="none"
        />
        <circle cx="110" cy="77" r="3" className="art-cyan-fill" />
      </g>
      <g className="art-node">
        <rect x="342" y="38" width="58" height="58" rx="8" />
        <text x="371" y="77" textAnchor="middle" className="art-formula">
          ƒ(x)
        </text>
      </g>
      <g className="art-node">
        <rect x="109" y="180" width="58" height="58" rx="8" />
        <path
          d="M121 197 Q130 193 138 198 Q146 193 155 197 V216 Q146 213 138 218 Q130 213 121 216 Z M138 198 V218"
          className="art-violet"
          fill="none"
        />
      </g>
      <g className="art-node">
        <rect x="367" y="176" width="61" height="61" rx="8" />
        <path d="M386 218 L396 194 L406 218 Z M382 209 H411" className="art-amber" fill="none" />
      </g>
      <g className="art-center">
        <rect x="205" y="100" width="80" height="80" rx="12" />
        <path d="M245 117 L251 134 L268 140 L251 146 L245 163 L239 146 L222 140 L239 134 Z" />
      </g>
      <circle cx="183" cy="65" r="4" className="art-cyan-fill" />
      <circle cx="315" cy="215" r="4" className="art-violet-fill" />
      <text x="245" y="270" textAnchor="middle" className="art-caption">
        EVERY GREAT DISCOVERY STARTS WITH A CONNECTION
      </text>
    </svg>
  );
}
