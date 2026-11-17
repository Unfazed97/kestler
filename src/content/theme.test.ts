// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest';
import { detectPageTheme, luminance, toRgb } from './theme';

describe('toRgb', () => {
  it('lit rgb() et rgba(), ignore le transparent', () => {
    expect(toRgb('rgb(33, 33, 33)')).toEqual([33, 33, 33]);
    expect(toRgb('rgba(255, 255, 255, 0.9)')).toEqual([255, 255, 255]);
    expect(toRgb('rgba(0, 0, 0, 0)')).toBeNull();
  });
});

describe('luminance', () => {
  it('va de 0 (noir) à 1 (blanc)', () => {
    expect(luminance([0, 0, 0])).toBe(0);
    expect(luminance([255, 255, 255])).toBeCloseTo(1);
  });
});

describe('detectPageTheme', () => {
  afterEach(() => {
    document.body.style.backgroundColor = '';
    document.documentElement.className = '';
  });

  it('suit la couleur de fond du site', () => {
    document.body.style.backgroundColor = 'rgb(33, 33, 33)';
    expect(detectPageTheme()).toBe('dark');
    document.body.style.backgroundColor = 'rgb(250, 249, 245)';
    expect(detectPageTheme()).toBe('light');
  });

  it('sans fond lisible, se fie à la classe de <html>', () => {
    document.documentElement.className = 'dark';
    expect(detectPageTheme()).toBe('dark');
  });
});
