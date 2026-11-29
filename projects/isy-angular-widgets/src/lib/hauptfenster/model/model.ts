import {Params, QueryParamsHandling, UrlTree} from '@angular/router';

export interface SkipTarget {
  label: string;
  target: string; // CSS-Selector, z.B. '#main-content'
}

interface HauptnavigationBasis {
  label: string;
  title?: string;
  disabled?: boolean;
  visible?: boolean;
}

export type HauptnavigationLink = HauptnavigationBasis & {
  target?: string;
  queryParams?: Params;
  queryParamsHandling?: QueryParamsHandling;
  fragment?: string;
  preserveFragment?: boolean;
  skipLocationChange?: boolean;
  replaceUrl?: boolean;
  state?: Record<string, unknown>;
  command?: (event: MouseEvent) => void;
} & (
    | {routerLink: string | readonly unknown[] | UrlTree; url?: never}
    | {url: string; routerLink?: never}
    | {routerLink?: never; url?: never}
  );

export interface HauptnavigationGruppe {
  label: string;
  visible?: boolean;
  items: HauptnavigationLink[];
}

export type HauptnavigationItem =
  | (HauptnavigationLink & {items?: never})
  | (HauptnavigationBasis & {
      items: HauptnavigationGruppe[];
      routerLink?: never;
      url?: never;
      command?: (event: MouseEvent) => void;
    });
