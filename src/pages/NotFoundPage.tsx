import React from 'react';
import { useNavigate } from 'react-router-dom';
import { EmptyState } from '../components/StatePrimitives';

export const NotFoundPage: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-mono text-slate-500 dark:text-slate-400">Erreur 404</p>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white mt-1">
          Page introuvable
        </h1>
      </div>

      <EmptyState
        title="Cette page n’existe pas"
        description="L’adresse demandée ne correspond à aucune section de Deutsch Master."
        actionLabel="Retour au tableau de bord"
        onAction={() => navigate('/')}
      />
    </div>
  );
};
