import { ActionQueueId } from '../../../core/models/dossier/action-queue.model';

/** Text of the primary "do it and move on" button of each queue — also named in the keyboard help. */
export const PRIMARY_ACTION_LABELS: Record<ActionQueueId, string> = {
  valider_pieces: 'Valider et suivant',
  ajouter_pieces: 'Ajouter et suivant',
  confirmer_prix: 'Confirmer et suivant',
  enregistrer_paiement: 'Enregistrer et suivant',
  etape_suivante: 'Passer et suivant',
};
