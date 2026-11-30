/// <reference types="astro/client" />

declare module "../lib/schema.mjs" {
  export function buildSchema(site: unknown): Record<string, unknown>;
}

declare module "../lib/themes.mjs" {
  export const themes: Record<
    string,
    {
      label: string;
      hero: string;
      header: string;
      schemaType: string;
      themeColor: string;
      faviconRadius: number;
      fonts: string[];
      colors: { accent: string; accentInk: string };
    }
  >;
  export const themeNames: string[];
}

declare module "../lib/hours.mjs" {
  export function shiftsOf(row: {
    day?: string;
    closed?: boolean;
    open?: string;
    close?: string;
    shifts?: { open: string; close: string }[];
  }): { open: string; close: string }[];
  export function formatClock(value: string): string;
  export function getStatus(
    date: Date,
    hours: unknown,
    timeZone?: string,
  ): {
    open: boolean;
    today: string;
    closeTime: string | null;
    next: { when: string; day: string; time: string } | null;
  };
  export function statusText(
    status: {
      open: boolean;
      closeTime: string | null;
      next: { when: string; day: string; time: string } | null;
    },
    phrases: Record<string, string>,
    dayNames: Record<string, string>,
  ): string;
}
