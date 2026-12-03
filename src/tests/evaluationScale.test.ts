import { describe, it, expect } from 'vitest';
import {
  formatScoreBr,
  getConceptMetadata,
  roundScore,
} from '../utils/evaluationScale';

describe('evaluationScale — Régua de Conceitos T4 English', () => {
  describe('roundScore e limites (clamping)', () => {
    it('deve arredondar para uma casa decimal e limitar entre 0 e 10', () => {
      expect(roundScore(8.96)).toBe(9.0);
      expect(roundScore(7.44)).toBe(7.4);
      expect(roundScore(-2.5)).toBe(0.0);
      expect(roundScore(11.3)).toBe(10.0);
    });
  });

  describe('getConceptMetadata — Classificação nas 6 faixas', () => {
    it('deve classificar 10,0 como Perfeito', () => {
      expect(getConceptMetadata(10).label).toBe('Perfeito');
      expect(getConceptMetadata(9.96).label).toBe('Perfeito');
    });

    it('deve classificar de 9,0 a 9,9 como Excelente', () => {
      expect(getConceptMetadata(9.0).label).toBe('Excelente');
      expect(getConceptMetadata(9.5).label).toBe('Excelente');
      expect(getConceptMetadata(9.9).label).toBe('Excelente');
    });

    it('deve classificar de 8,0 a 8,9 como Muito Bom', () => {
      expect(getConceptMetadata(8.0).label).toBe('Muito Bom');
      expect(getConceptMetadata(8.9).label).toBe('Muito Bom');
    });

    it('deve classificar de 7,0 a 7,9 como Bom', () => {
      expect(getConceptMetadata(7.0).label).toBe('Bom');
      expect(getConceptMetadata(7.9).label).toBe('Bom');
    });

    it('deve classificar de 5,0 a 6,9 como Em Evolução', () => {
      expect(getConceptMetadata(5.0).label).toBe('Em Evolução');
      expect(getConceptMetadata(6.9).label).toBe('Em Evolução');
    });

    it('deve classificar abaixo de 5,0 como Requer Reforço', () => {
      expect(getConceptMetadata(4.9).label).toBe('Requer Reforço');
      expect(getConceptMetadata(0).label).toBe('Requer Reforço');
    });
  });

  describe('formatScoreBr', () => {
    it('deve formatar notas com vírgula e retornar traço para valores ausentes', () => {
      expect(formatScoreBr(9)).toBe('9,0');
      expect(formatScoreBr(8.75)).toBe('8,8');
      expect(formatScoreBr(null)).toBe('—');
      expect(formatScoreBr(undefined)).toBe('—');
    });
  });
});