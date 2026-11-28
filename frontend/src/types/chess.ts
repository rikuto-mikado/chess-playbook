export type Side = "w" | "b";
export type AnnotationColor = "green" | "red" | "blue" | "yellow";

export interface BoardArrow {
  from: string;
  to: string;
  color: AnnotationColor;
}

export interface SquareHighlight {
  square: string;
  color: AnnotationColor;
  label?: string;
}

export type MoveAnnotation = "!" | "!!" | "?" | "??" | "!?" | "?!";
