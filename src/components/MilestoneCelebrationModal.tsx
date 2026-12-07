import { Trophy, Sparkles, Award, X, ArrowRight } from 'lucide-react';
import type { MilestonePercent } from '../data/courseCatalog';

interface MilestoneCelebrationModalProps {
  milestone: MilestonePercent;
  moduleName: string;
  completedCount: number;
  totalCount: number;
  onClose: () => void;
}

const MILESTONE_CONTENT: Record<
  MilestonePercent,
  {
    badge: string;
    title: string;
    message: string;
    accentColor: string;
    bgColor: string;
  }
> = {
  25: {
    badge: '25% Concluído!',
    title: 'Ótimo começo!',
    message:
      'Você já completou um quarto deste módulo! Continue nesse ritmo constante que a evolução vem rápido.',
    accentColor: '#2563EB',
    bgColor: '#DBEAFE',
  },
  50: {
    badge: '50% Concluído!',
    title: 'Metade do caminho vencida!',
    message:
      'Incrível! Você chegou à metade deste módulo. O conteúdo mais importante já faz parte da sua bagagem!',
    accentColor: '#D97706',
    bgColor: '#FEF3C7',
  },
  100: {
    badge: '100% Concluído!',
    title: 'Módulo Finalizado!',
    message:
      'Parabéns! Você concluiu todas as aulas deste módulo. Agora fale com o Prof. Henrique para realizar sua avaliação semestral e liberar o próximo nível!',
    accentColor: '#166534',
    bgColor: '#DCFCE7',
  },
};

export function MilestoneCelebrationModal({
  milestone,
  moduleName,
  completedCount,
  totalCount,
  onClose,
}: MilestoneCelebrationModalProps) {
  const content = MILESTONE_CONTENT[milestone];

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(24, 24, 24, 0.7)',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        padding: '1rem',
        zIndex: 1200,
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          position: 'relative',
          backgroundColor: '#FFFFFF',
          border: '3.5px solid #181818',
          borderRadius: '22px',
          padding: '2.25rem 1.85rem',
          width: '100%',
          maxWidth: '460px',
          boxShadow: '8px 8px 0px #181818',
          textAlign: 'center',
        }}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar conquista"
          style={{
            position: 'absolute',
            top: '14px',
            right: '14px',
            backgroundColor: '#F4EFE6',
            border: '2px solid #181818',
            borderRadius: '8px',
            width: '32px',
            height: '32px',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
          }}
        >
          <X size={18} />
        </button>

        {/* Ícone principal */}
        <div
          style={{
            width: '72px',
            height: '72px',
            borderRadius: '20px',
            backgroundColor: content.bgColor,
            border: '3px solid #181818',
            boxShadow: '4px 4px 0px #181818',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 1.15rem',
            transform: 'rotate(-4deg)',
          }}
        >
          {milestone === 100 ? (
            <Trophy size={36} color={content.accentColor} strokeWidth={2.5} />
          ) : milestone === 50 ? (
            <Award size={36} color={content.accentColor} strokeWidth={2.5} />
          ) : (
            <Sparkles size={36} color={content.accentColor} strokeWidth={2.5} />
          )}
        </div>

        {/* Badge de Percentual */}
        <span
          style={{
            display: 'inline-block',
            backgroundColor: content.bgColor,
            color: content.accentColor,
            border: '2px solid #181818',
            borderRadius: '999px',
            padding: '0.25rem 0.9rem',
            fontSize: '0.8rem',
            fontWeight: 900,
            textTransform: 'uppercase',
            marginBottom: '0.7rem',
          }}
        >
          {content.badge}
        </span>

        <h2
          style={{
            fontSize: '1.65rem',
            color: '#181818',
            margin: '0 0 0.45rem',
          }}
        >
          {content.title}
        </h2>

        <div
          style={{
            fontSize: '0.88rem',
            fontWeight: 800,
            color: '#555555',
            marginBottom: '1rem',
          }}
        >
          {moduleName} ({completedCount}/{totalCount} aulas)
        </div>

        {/* Barra de progresso visual */}
        <div
          style={{
            width: '100%',
            height: '14px',
            backgroundColor: '#F4EFE6',
            border: '2px solid #181818',
            borderRadius: '999px',
            overflow: 'hidden',
            marginBottom: '1.25rem',
          }}
        >
          <div
            style={{
              width: `${milestone}%`,
              height: '100%',
              backgroundColor: content.accentColor,
              transition: 'width 0.4s ease',
            }}
          />
        </div>

        <p
          style={{
            color: '#333333',
            fontSize: '0.96rem',
            lineHeight: 1.55,
            margin: '0 0 1.65rem',
          }}
        >
          {content.message}
        </p>

        <button
          type="button"
          onClick={onClose}
          style={{
            width: '100%',
            backgroundColor: 'var(--brand-red)',
            color: '#FFFFFF',
            border: '2.5px solid #181818',
            borderRadius: '12px',
            padding: '0.9rem 1.25rem',
            fontWeight: 800,
            fontSize: '1rem',
            cursor: 'pointer',
            boxShadow: '4px 4px 0px #181818',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.55rem',
            fontFamily: 'var(--font-subtitle)',
          }}
        >
          <span>Continuar Estudos</span>
          <ArrowRight size={19} />
        </button>
      </div>
    </div>
  );
}