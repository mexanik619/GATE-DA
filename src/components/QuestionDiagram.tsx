import React from "react";

interface QuestionDiagramProps {
  type: "venn" | "normal_dist" | "vector_projection" | "optimization_curve" | "bst" | "er_diagram" | "svm_margin" | "alpha_beta";
}

export const QuestionDiagram: React.FC<QuestionDiagramProps> = ({ type }) => {
  switch (type) {
    case "normal_dist":
      return (
        <div className="flex flex-col items-center my-4 bg-neutral-50/50 p-4 border border-neutral-100 rounded">
          <svg width="380" height="160" viewBox="0 0 380 160" className="max-w-full">
            {/* Shaded Area for Normal Distribution (e.g. within 1 std dev) */}
            <path
              d="M 120 130 L 120 74 C 140 50, 160 30, 190 30 C 220 30, 240 50, 260 74 L 260 130 Z"
              fill="rgba(229, 229, 229, 0.7)"
            />
            
            {/* Main Bell Curve */}
            <path
              d="M 30 130 C 90 130, 110 130, 130 90 C 150 50, 170 30, 190 30 C 210 30, 230 50, 250 90 C 270 130, 290 130, 350 130"
              fill="none"
              stroke="#171717"
              strokeWidth="2"
            />
            
            {/* Axis Lines */}
            <line x1="20" y1="130" x2="360" y2="130" stroke="#171717" strokeWidth="1.5" />
            
            {/* Dotted lines for std devs */}
            <line x1="190" y1="30" x2="190" y2="130" stroke="#737373" strokeWidth="1.5" strokeDasharray="3,3" />
            <line x1="120" y1="74" x2="120" y2="130" stroke="#a3a3a3" strokeWidth="1" strokeDasharray="3,3" />
            <line x1="260" y1="74" x2="260" y2="130" stroke="#a3a3a3" strokeWidth="1" strokeDasharray="3,3" />
            
            {/* Labels and values */}
            <text x="190" y="145" textAnchor="middle" className="text-[10px] font-mono fill-neutral-800 font-semibold">μ</text>
            <text x="120" y="145" textAnchor="middle" className="text-[10px] font-mono fill-neutral-500">μ - σ</text>
            <text x="260" y="145" textAnchor="middle" className="text-[10px] font-mono fill-neutral-500">μ + σ</text>
            
            {/* Percentage indicator */}
            <text x="190" y="70" textAnchor="middle" className="text-[10px] font-sans fill-neutral-700 italic">~68.2%</text>
            
            <text x="190" y="15" textAnchor="middle" className="text-[9px] font-mono fill-neutral-400">Figure 2.1: Probability Density Function (Gaussian Model)</text>
          </svg>
        </div>
      );

    case "vector_projection":
      return (
        <div className="flex flex-col items-center my-4 bg-neutral-50/50 p-4 border border-neutral-100 rounded">
          <svg width="380" height="160" viewBox="0 0 380 160" className="max-w-full">
            {/* Draw grid background */}
            <defs>
              <pattern id="grid" width="20" height="20" patternUnits="userSpaceOnUse">
                <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#f5f5f5" strokeWidth="1" />
              </pattern>
            </defs>
            <rect width="380" height="160" fill="url(#grid)" rx="4" />
            
            {/* Origin (50, 130) */}
            {/* Vector u (horizontal base) */}
            <line x1="50" y1="130" x2="330" y2="130" stroke="#a3a3a3" strokeWidth="1.5" />
            <polygon points="330,130 320,125 320,135" fill="#a3a3a3" />
            
            {/* Vector v (slanted) */}
            <line x1="50" y1="130" x2="230" y2="40" stroke="#171717" strokeWidth="2" />
            <polygon points="230,40 218,46 224,36" fill="#171717" />
            
            {/* Orthogonal projection dotted line */}
            <line x1="230" y1="40" x2="230" y2="130" stroke="#737373" strokeWidth="1.5" strokeDasharray="4,4" />
            
            {/* Square for right-angle marker */}
            <rect x="220" y="120" width="10" height="10" fill="none" stroke="#737373" strokeWidth="1" />
            
            {/* Projection vector p */}
            <line x1="50" y1="130" x2="230" y2="130" stroke="#171717" strokeWidth="3" />
            <polygon points="230,130 220,124 220,136" fill="#171717" />
            
            {/* Labels */}
            <text x="140" y="70" className="text-xs font-serif italic fill-neutral-900 font-bold">v</text>
            <text x="310" y="120" className="text-xs font-serif italic fill-neutral-500 font-bold">u</text>
            <text x="140" y="145" className="text-xs font-serif italic fill-neutral-900 font-bold">p = proj_u(v)</text>
            <text x="75" y="122" className="text-[10px] font-serif fill-neutral-600">θ</text>
            
            {/* Angle arc */}
            <path d="M 70 130 A 20 20 0 0 0 65 122" fill="none" stroke="#737373" strokeWidth="1" />
            
            <text x="190" y="15" textAnchor="middle" className="text-[9px] font-mono fill-neutral-400">Figure 3.1: Orthogonal Projection onto Vector Subspaces</text>
          </svg>
        </div>
      );

    case "optimization_curve":
      return (
        <div className="flex flex-col items-center my-4 bg-neutral-50/50 p-4 border border-neutral-100 rounded">
          <svg width="380" height="160" viewBox="0 0 380 160" className="max-w-full">
            {/* Coordinate axes */}
            <line x1="40" y1="130" x2="340" y2="130" stroke="#a3a3a3" strokeWidth="1" />
            <line x1="70" y1="20" x2="70" y2="140" stroke="#a3a3a3" strokeWidth="1" />
            
            {/* Polynomial Curve f(x) = x^3 - 3x^2 - 9x + 15 */}
            {/* We map Local Max (-1, 20) -> (120, 40) */}
            {/* Local Min (3, -12) -> (240, 120) */}
            <path
              d="M 50 120 C 90 20, 140 40, 180 80 C 210 110, 230 120, 250 120 C 270 120, 310 10, 330 20"
              fill="none"
              stroke="#171717"
              strokeWidth="2"
            />
            
            {/* Critical points markers */}
            <circle cx="120" cy="44" r="4" fill="#ef4444" stroke="#171717" strokeWidth="1" />
            <circle cx="243" cy="120" r="4" fill="#22c55e" stroke="#171717" strokeWidth="1" />
            
            {/* Guidelines */}
            <line x1="120" y1="44" x2="120" y2="130" stroke="#737373" strokeWidth="1" strokeDasharray="2,2" />
            <line x1="243" y1="120" x2="243" y2="130" stroke="#737373" strokeWidth="1" strokeDasharray="2,2" />
            
            {/* Labels */}
            <text x="120" y="32" textAnchor="middle" className="text-[10px] font-sans fill-neutral-900 font-semibold">Local Max (-1, 20)</text>
            <text x="243" y="137" textAnchor="middle" className="text-[10px] font-sans fill-neutral-900 font-semibold">Local Min (3, -12)</text>
            <text x="120" y="142" textAnchor="middle" className="text-[8px] font-mono fill-neutral-500">x = -1</text>
            <text x="243" y="142" textAnchor="middle" className="text-[8px] font-mono fill-neutral-500">x = 3</text>
            
            {/* Function label */}
            <text x="330" y="50" textAnchor="end" className="text-[10px] font-serif fill-neutral-600 italic">f(x)</text>
            
            <text x="190" y="15" textAnchor="middle" className="text-[9px] font-mono fill-neutral-400">Figure 4.1: Critical Point Extrema on Closed Interval</text>
          </svg>
        </div>
      );

    case "bst":
      return (
        <div className="flex flex-col items-center my-4 bg-neutral-50/50 p-4 border border-neutral-100 rounded">
          <svg width="380" height="160" viewBox="0 0 380 160" className="max-w-full">
            {/* Connectors */}
            <line x1="190" y1="35" x2="120" y2="70" stroke="#171717" strokeWidth="1.5" />
            <line x1="190" y1="35" x2="260" y2="70" stroke="#171717" strokeWidth="1.5" />
            
            <line x1="120" y1="75" x2="70" y2="110" stroke="#171717" strokeWidth="1.5" />
            <line x1="120" y1="75" x2="170" y2="110" stroke="#171717" strokeWidth="1.5" />
            
            {/* Root Node (50) */}
            <circle cx="190" cy="35" r="16" fill="white" stroke="#171717" strokeWidth="2" />
            <text x="190" y="39" textAnchor="middle" className="text-[11px] font-mono font-bold fill-neutral-900">50</text>
            
            {/* Left Node (30) */}
            <circle cx="120" cy="75" r="16" fill="white" stroke="#171717" strokeWidth="2" />
            <text x="120" y="79" textAnchor="middle" className="text-[11px] font-mono font-bold fill-neutral-900">30</text>
            
            {/* Right Node (70) */}
            <circle cx="260" cy="75" r="16" fill="white" stroke="#171717" strokeWidth="2" />
            <text x="260" y="79" textAnchor="middle" className="text-[11px] font-mono font-bold fill-neutral-900">70</text>
            
            {/* Left-Left Node (20) */}
            <circle cx="70" cy="115" r="16" fill="white" stroke="#171717" strokeWidth="1.5" />
            <text x="70" y="119" textAnchor="middle" className="text-[10px] font-mono fill-neutral-800">20</text>
            
            {/* Left-Right Node (40) */}
            <circle cx="170" cy="115" r="16" fill="white" stroke="#171717" strokeWidth="1.5" />
            <text x="170" y="119" textAnchor="middle" className="text-[10px] font-mono fill-neutral-800">40</text>
            
            {/* Traversing label */}
            <path d="M 50 145 L 330 145" stroke="#737373" strokeWidth="1" strokeDasharray="3,3" />
            <polygon points="330,145 322,141 322,149" fill="#737373" />
            <text x="190" y="140" textAnchor="middle" className="text-[9px] font-mono fill-neutral-500 uppercase tracking-wider">In-Order: Left ➔ Root ➔ Right</text>
            
            <text x="190" y="12" textAnchor="middle" className="text-[9px] font-mono fill-neutral-400">Figure 5.1: Binary Search Tree Traversals</text>
          </svg>
        </div>
      );

    case "er_diagram":
      return (
        <div className="flex flex-col items-center my-4 bg-neutral-50/50 p-4 border border-neutral-100 rounded">
          <svg width="380" height="160" viewBox="0 0 380 160" className="max-w-full">
            {/* Entities (Rectangles) */}
            <rect x="30" y="60" width="80" height="35" fill="white" stroke="#171717" strokeWidth="2" rx="2" />
            <text x="70" y="82" textAnchor="middle" className="text-xs font-display font-semibold fill-neutral-900">Student</text>
            
            <rect x="270" y="60" width="80" height="35" fill="white" stroke="#171717" strokeWidth="2" rx="2" />
            <text x="310" y="82" textAnchor="middle" className="text-xs font-display font-semibold fill-neutral-900">Course</text>
            
            {/* Relationship (Diamond) */}
            <polygon points="190,55 225,77.5 190,100 155,77.5" fill="white" stroke="#171717" strokeWidth="2" />
            <text x="190" y="81" textAnchor="middle" className="text-[10px] font-display font-semibold fill-neutral-800">Enroll</text>
            
            {/* Attributes (Ovals) */}
            {/* Underlined ID for Student */}
            <ellipse cx="70" cy="25" rx="35" ry="12" fill="white" stroke="#737373" strokeWidth="1" />
            <text x="70" y="28" textAnchor="middle" className="text-[9px] font-mono fill-neutral-800 underline">StudentID</text>
            
            <ellipse cx="310" cy="25" rx="35" ry="12" fill="white" stroke="#737373" strokeWidth="1" />
            <text x="310" y="28" textAnchor="middle" className="text-[9px] font-mono fill-neutral-800 underline">CourseID</text>
            
            {/* Connectors */}
            <line x1="70" y1="37" x2="70" y2="60" stroke="#737373" strokeWidth="1" />
            <line x1="310" y1="37" x2="310" y2="60" stroke="#737373" strokeWidth="1" />
            <line x1="110" y1="77.5" x2="155" y2="77.5" stroke="#171717" strokeWidth="1.5" />
            <line x1="225" y1="77.5" x2="270" y2="77.5" stroke="#171717" strokeWidth="1.5" />
            
            {/* Cardinality labels */}
            <text x="125" y="70" className="text-[11px] font-mono font-bold fill-neutral-800">M</text>
            <text x="255" y="70" className="text-[11px] font-mono font-bold fill-neutral-800">N</text>
            
            <text x="190" y="140" textAnchor="middle" className="text-[9px] font-mono fill-neutral-400">Figure 6.1: Entity-Relationship Relational Database Schema</text>
          </svg>
        </div>
      );

    case "svm_margin":
      return (
        <div className="flex flex-col items-center my-4 bg-neutral-50/50 p-4 border border-neutral-100 rounded">
          <svg width="380" height="160" viewBox="0 0 380 160" className="max-w-full">
            {/* Scatter points */}
            {/* Class +1 (circles with green) */}
            <circle cx="80" cy="40" r="4" fill="#22c55e" stroke="#15803d" strokeWidth="1" />
            <circle cx="120" cy="30" r="4" fill="#22c55e" stroke="#15803d" strokeWidth="1" />
            <circle cx="90" cy="70" r="4" fill="#22c55e" stroke="#15803d" strokeWidth="1" />
            <circle cx="140" cy="55" r="4" fill="#22c55e" stroke="#15803d" strokeWidth="1" /> {/* Support Vector */}
            <circle cx="140" cy="55" r="8" fill="none" stroke="#15803d" strokeWidth="1" strokeDasharray="2,2" />
            
            {/* Class -1 (squares with red) */}
            <rect x="236" y="96" width="8" height="8" fill="#ef4444" stroke="#b91c1c" strokeWidth="1" /> {/* Support Vector */}
            <circle cx="240" cy="100" r="8" fill="none" stroke="#b91c1c" strokeWidth="1" strokeDasharray="2,2" />
            
            <rect x="276" y="116" width="8" height="8" fill="#ef4444" stroke="#b91c1c" strokeWidth="1" />
            <rect x="296" y="86" width="8" height="8" fill="#ef4444" stroke="#b91c1c" strokeWidth="1" />
            <rect x="266" y="136" width="8" height="8" fill="#ef4444" stroke="#b91c1c" strokeWidth="1" />
            
            {/* Separating Hyperplane w^T x + b = 0 */}
            <line x1="70" y1="130" x2="310" y2="50" stroke="#171717" strokeWidth="2" />
            
            {/* Margin Boundary hyperplanes */}
            <line x1="90" y1="120" x2="330" y2="40" stroke="#737373" strokeWidth="1.2" strokeDasharray="3,3" />
            <line x1="50" y1="140" x2="290" y2="60" stroke="#737373" strokeWidth="1.2" strokeDasharray="3,3" />
            
            {/* Margin labels */}
            <path d="M 140 55 L 190 71.6" stroke="#171717" strokeWidth="1" strokeDasharray="2,2" />
            <path d="M 240 100 L 190 83.4" stroke="#171717" strokeWidth="1" strokeDasharray="2,2" />
            
            {/* Dimension indicators */}
            <text x="190" y="125" textAnchor="middle" className="text-[10px] font-sans fill-neutral-800 font-semibold">Separating Hyperplane</text>
            <text x="280" y="32" className="text-[9px] font-mono fill-neutral-500 font-bold">Margin = 2 / ||w||</text>
            
            <text x="190" y="14" textAnchor="middle" className="text-[9px] font-mono fill-neutral-400">Figure 7.1: Support Vector Machine (SVM) Decision Boundary</text>
          </svg>
        </div>
      );

    case "alpha_beta":
      return (
        <div className="flex flex-col items-center my-4 bg-neutral-50/50 p-4 border border-neutral-100 rounded">
          <svg width="380" height="160" viewBox="0 0 380 160" className="max-w-full">
            {/* Root Node A */}
            <polygon points="190,15 205,35 175,35" fill="white" stroke="#171717" strokeWidth="2" />
            <text x="190" y="32" textAnchor="middle" className="text-[10px] font-mono font-bold fill-neutral-900">A</text>
            
            {/* Connectors level 1 */}
            <line x1="185" y1="35" x2="110" y2="65" stroke="#171717" strokeWidth="1.5" />
            <line x1="195" y1="35" x2="270" y2="65" stroke="#171717" strokeWidth="1.5" />
            
            {/* Node B (MIN) and C (MIN) */}
            <circle cx="110" cy="75" r="14" fill="white" stroke="#171717" strokeWidth="2" />
            <text x="110" y="79" textAnchor="middle" className="text-[10px] font-mono font-bold fill-neutral-900">B</text>
            
            <circle cx="270" cy="75" r="14" fill="white" stroke="#171717" strokeWidth="2" />
            <text x="270" y="79" textAnchor="middle" className="text-[10px] font-mono font-bold fill-neutral-900">C</text>
            
            {/* Connectors level 2 */}
            <line x1="100" y1="85" x2="70" y2="115" stroke="#171717" strokeWidth="1.5" />
            <line x1="120" y1="85" x2="150" y2="115" stroke="#171717" strokeWidth="1.5" />
            
            {/* Node D (MAX) and E (MAX) */}
            <polygon points="70,110 82,128 58,128" fill="white" stroke="#171717" strokeWidth="1.5" />
            <text x="70" y="125" textAnchor="middle" className="text-[9px] font-mono font-bold fill-neutral-900">D</text>
            
            <polygon points="150,110 162,128 138,128" fill="white" stroke="#171717" strokeWidth="1.5" />
            <text x="150" y="125" textAnchor="middle" className="text-[9px] font-mono font-bold fill-neutral-900">E</text>
            
            {/* Leaf nodes & values */}
            <text x="60" y="150" textAnchor="middle" className="text-[11px] font-mono font-bold fill-neutral-800">3</text>
            <text x="80" y="150" textAnchor="middle" className="text-[11px] font-mono font-bold fill-neutral-800">4</text>
            <line x1="70" y1="128" x2="60" y2="140" stroke="#737373" strokeWidth="1" />
            <line x1="70" y1="128" x2="80" y2="140" stroke="#737373" strokeWidth="1" />
            
            <text x="140" y="150" textAnchor="middle" className="text-[11px] font-mono font-bold fill-neutral-800">5</text>
            <text x="160" y="150" textAnchor="middle" className="text-[11px] font-mono font-bold fill-neutral-400">9</text>
            <line x1="150" y1="128" x2="140" y2="140" stroke="#737373" strokeWidth="1" />
            <line x1="150" y1="128" x2="160" y2="140" stroke="#a3a3a3" strokeWidth="1" strokeDasharray="2,2" />
            
            {/* Pruned mark */}
            <line x1="155" y1="135" x2="165" y2="145" stroke="#ef4444" strokeWidth="2.5" />
            <line x1="165" y1="135" x2="155" y2="145" stroke="#ef4444" strokeWidth="2.5" />
            <text x="172" y="142" className="text-[8px] font-mono text-red-500 font-bold uppercase">Pruned</text>
            
            {/* Alpha/Beta indicator box */}
            <rect x="210" y="110" width="130" height="35" fill="none" stroke="#e5e5e5" strokeWidth="1" rx="2" />
            <text x="215" y="122" className="text-[8px] font-mono fill-neutral-500 font-semibold">β-Cutoff check at B:</text>
            <text x="215" y="137" className="text-[8.5px] font-mono fill-red-600 font-bold">E value (5) ≥ β of B (4)</text>
            
            <text x="190" y="8" textAnchor="middle" className="text-[9px] font-mono fill-neutral-400">Figure 8.1: Alpha-Beta Search Game Pruning Tree</text>
          </svg>
        </div>
      );

    case "venn":
    default:
      return (
        <div className="flex flex-col items-center my-4 bg-neutral-50/50 p-4 border border-neutral-100 rounded">
          <svg width="380" height="160" viewBox="0 0 380 160" className="max-w-full">
            {/* Main Universal Set rectangle */}
            <rect x="30" y="25" width="320" height="110" fill="white" stroke="#737373" strokeWidth="1.5" rx="3" />
            <text x="330" y="42" className="text-xs font-mono font-bold fill-neutral-400">U</text>
            
            {/* Shaded intersection */}
            <path
              d="M 170 80 A 45 45 0 0 0 210 80 A 45 45 0 0 0 170 80 Z"
              fill="rgba(115, 115, 115, 0.25)"
            />
            
            {/* Circle A */}
            <circle cx="155" cy="80" r="45" fill="none" stroke="#171717" strokeWidth="2" />
            <text x="125" y="84" className="text-sm font-display font-bold fill-neutral-950">A</text>
            
            {/* Circle B */}
            <circle cx="225" cy="80" r="45" fill="none" stroke="#171717" strokeWidth="2" />
            <text x="250" y="84" className="text-sm font-display font-bold fill-neutral-950">B</text>
            
            {/* Label for Intersection */}
            <text x="190" y="83" textAnchor="middle" className="text-[10px] font-mono font-semibold fill-neutral-800">A ∩ B</text>
            
            <text x="190" y="14" textAnchor="middle" className="text-[9px] font-mono fill-neutral-400">Figure 1.1: Venn Intersection of Discrete Probability Events</text>
          </svg>
        </div>
      );
  }
};
