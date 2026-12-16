export function Tree() {
  return (
    <>
      <rect x={-6} y={14} width={12} height={32} rx={5} fill="#c79b74" />
      <circle cx={-18} cy={4} r={20} fill="#8fd3ae" />
      <circle cx={18} cy={4} r={20} fill="#8fd3ae" />
      <circle cy={-16} r={25} fill="#a5dfbf" />
      <g fill="#ff9d94">
        <circle cx={-14} cy={-12} r={4.5} />
        <circle cx={12} cy={-22} r={4.5} />
        <circle cx={14} cy={4} r={4.5} />
      </g>
    </>
  );
}

export function CherryTree() {
  return (
    <>
      <path
        d="M-5 46 C-2 26 -12 16 -20 8 M0 30 C6 18 14 12 22 6"
        stroke="#b08672"
        strokeWidth={9}
      />
      <g fill="#ffc2d2">
        <circle cx={-24} cy={-2} r={20} />
        <circle cx={24} cy={-2} r={20} />
        <circle cx={-2} cy={4} r={16} />
      </g>
      <circle cy={-20} r={24} fill="#ffd7e1" />
      <g fill="#ffffff">
        <circle cx={-22} cy={-6} r={3.5} />
        <circle cx={6} cy={-26} r={3.5} />
        <circle cx={26} cy={2} r={3.5} />
        <circle cx={-8} cy={-12} r={3.5} />
      </g>
    </>
  );
}

export function PineTrees() {
  return (
    <>
      <rect x={-27} y={30} width={9} height={16} rx={3} fill="#a97f5d" />
      <rect x={14} y={34} width={9} height={14} rx={3} fill="#a97f5d" />
      <path d="M-22 -44 L2 -4 H-46Z" fill="#7cc3a0" />
      <path d="M-22 -22 L8 34 H-52Z" fill="#69b592" />
      <path d="M18 -20 L38 10 H-2Z" fill="#94d3b3" />
      <path d="M18 -2 L44 38 H-8Z" fill="#82c8a5" />
    </>
  );
}

export function SnowyPines() {
  return (
    <>
      <rect x={-5} y={34} width={10} height={14} rx={3} fill="#a98d78" />
      <path d="M0 -10 L34 38 H-34Z" fill="#8cc7cf" />
      <path d="M0 -44 L24 4 H-24Z" fill="#a3d6dc" />
      <path
        d="M0 -44 L14 -16 L6 -11 L0 -17 L-7 -11 L-14 -16Z M-24 24 L-34 38 H-16Z M24 24 L34 38 H16Z"
        fill="#ffffff"
      />
    </>
  );
}

export function PalmTree() {
  return (
    <>
      <path
        d="M4 46 C10 20 8 2 -2 -14"
        stroke="#cfa377"
        strokeWidth={10}
      />
      <path
        d="M-2 -16 C-22 -34 -44 -22 -46 -2 C-32 -14 -18 -12 -2 -16Z M-2 -16 C18 -36 42 -26 46 -4 C32 -16 18 -12 -2 -16Z"
        fill="#7fcfa6"
      />
      <path
        d="M-2 -16 C-8 -38 -26 -46 -38 -38 C-22 -34 -14 -26 -2 -16Z M-2 -16 C4 -40 24 -48 36 -38 C20 -34 12 -28 -2 -16Z"
        fill="#9bdcba"
      />
      <g fill="#b98560">
        <circle cx={-6} cy={-10} r={5} />
        <circle cx={5} cy={-9} r={5} />
      </g>
    </>
  );
}

export function Mushrooms() {
  return (
    <>
      <path d="M-18 8 V34 Q-8 42 2 34 V8Z" fill="#fff6ea" />
      <path d="M-38 12 C-36 -26 20 -26 22 12Z" fill="#ff9d94" />
      <g fill="#ffffff">
        <circle cx={-20} cy={-4} r={5} />
        <circle cx={0} cy={-8} r={6} />
        <circle cx={11} cy={5} r={4} />
      </g>
      <path d="M24 24 V40 Q30 44 36 40 V24Z" fill="#fff6ea" />
      <path d="M14 28 C16 6 44 6 46 28Z" fill="#ffcf86" />
    </>
  );
}

export function Pond() {
  return (
    <>
      <ellipse cy={10} rx={50} ry={26} fill="#8ed5f2" />
      <ellipse cy={7} rx={44} ry={21} fill="#b4e6f9" />
      <path
        d="M-24 4 q8 -5 16 0 M4 14 q8 -5 16 0"
        stroke="#ffffff"
        strokeWidth={3}
      />
      <path d="M22 0 a11 7 0 1 0 8 7 L22 5Z" fill="#8fd3ae" />
      <circle cx={18} cy={2} r={4} fill="#ffc2d2" />
    </>
  );
}

export function Flowers() {
  const flowers = [
    { x: -24, y: 8, color: "#ffffff" },
    { x: 2, y: -6, color: "#ffc2cf" },
    { x: 24, y: 12, color: "#c9d3ff" },
  ];
  return (
    <>
      {flowers.map(({ x, y, color }) => (
        <g key={x} transform={`translate(${x} ${y})`}>
          <path d="M0 8 V30 M0 24 q8 -2 10 -9" stroke="#84c9a2" strokeWidth={4} />
          <g fill={color}>
            <circle cy={-8} r={6.5} />
            <circle cx={8} cy={-2} r={6.5} />
            <circle cx={5} cy={7} r={6.5} />
            <circle cx={-5} cy={7} r={6.5} />
            <circle cx={-8} cy={-2} r={6.5} />
          </g>
          <circle r={4.5} fill="#ffd067" />
        </g>
      ))}
    </>
  );
}
